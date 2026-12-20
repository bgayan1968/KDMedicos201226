import json
from urllib.error import HTTPError, URLError

import server


MAX_REQUEST_BYTES = 16_384


def read_json(environ):
    try:
        length = int(environ.get("CONTENT_LENGTH") or "0")
    except ValueError:
        return None, "Invalid request."
    if length < 1 or length > MAX_REQUEST_BYTES:
        return None, "The request is too large."

    body = environ["wsgi.input"].read(length)
    try:
        payload = json.loads(body.decode("utf-8"))
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, "We couldn't read that message. Please check the form and try again."
    if not isinstance(payload, dict):
        return None, "Please complete the form and try again."
    return payload, None


def json_response(start_response, status, payload):
    body = json.dumps(payload).encode("utf-8")
    start_response(
        "%d %s" % (status, "OK" if status == 200 else "Error"),
        [
            ("Content-Type", "application/json; charset=utf-8"),
            ("Content-Length", str(len(body))),
            ("Cache-Control", "no-store"),
            ("X-Content-Type-Options", "nosniff"),
        ],
    )
    return [body]


def handle_chat(environ):
    payload, error = read_json(environ)
    if error:
        return 400, {"error": error}

    question = server.KDMedicosHandler.clean_text(payload.get("message"), server.MAX_CHAT_MESSAGE_LENGTH)
    if not question:
        return 400, {"error": "Type a question before sending it."}

    api_key = server.os.environ.get("OPENAI_API_KEY", "").strip()
    if not api_key or api_key.lower() in (
        "your_openai_api_key_here",
        "replace_with_your_api_key",
        "replace_me",
    ):
        return 503, {"error": "The chat assistant isn't configured yet. Add OPENAI_API_KEY to the Vercel project environment variables."}

    model = server.os.environ.get("OPENAI_MODEL", server.DEFAULT_OPENAI_MODEL).strip() or server.DEFAULT_OPENAI_MODEL
    try:
        answer = server.KDMedicosHandler.get_chat_answer(question, api_key, model)
    except FileNotFoundError:
        return 503, {"error": "The shop information document is unavailable. Please contact KD Medicos directly."}
    except HTTPError as request_error:
        if request_error.code == 401:
            message = "The OpenAI API key was rejected. Check OPENAI_API_KEY in the Vercel project environment variables."
        elif request_error.code == 429:
            message = "OpenAI returned HTTP 429. Check the API project's quota, billing, and rate limits, then retry."
        else:
            message = "The chat assistant is temporarily unavailable. Please try again shortly."
        return 502, {"error": message}
    except (TimeoutError, URLError, OSError, UnicodeDecodeError, json.JSONDecodeError):
        return 502, {"error": "The chat assistant couldn't connect just now. Please try again shortly."}
    except (KeyError, IndexError, TypeError, ValueError):
        return 502, {"error": "The chat assistant returned an unreadable response. Please try again."}
    return 200, {"answer": answer}


def handle_inquiries(payload):
    if str(payload.get("website", "")).strip():
        return 400, {"error": "The message could not be accepted."}

    name = server.KDMedicosHandler.clean_text(payload.get("name"), 100)
    email = server.KDMedicosHandler.clean_text(payload.get("email"), 254).lower()
    phone = server.KDMedicosHandler.clean_text(payload.get("phone"), 30)
    message = server.KDMedicosHandler.clean_text(payload.get("message"), 2000)

    if not name or not message:
        return 400, {"error": "Please add your name and message."}
    if not email and not phone:
        return 400, {"error": "Please add an email address or phone number so we can reply."}
    if email and not server.EMAIL_RE.fullmatch(email):
        return 400, {"error": "Please enter a valid email address."}

    return 503, {
        "error": "Online inquiry storage isn't configured for this deployment. Please connect a persistent database or contact the shop directly."
    }


def app(environ, start_response):
    path = environ.get("PATH_INFO", "")
    if environ.get("REQUEST_METHOD") == "POST" and path.rstrip("/").endswith("/chat"):
        status, payload = handle_chat(environ)
        return json_response(start_response, status, payload)
    if environ.get("REQUEST_METHOD") == "POST" and path.rstrip("/").endswith("/inquiries"):
        payload, error = read_json(environ)
        if error:
            return json_response(start_response, 400, {"error": error})
        status, response = handle_inquiries(payload)
        return json_response(start_response, status, response)
    return json_response(start_response, 404, {"error": "Not found."})
