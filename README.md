# KD Medicos

A responsive local pharmacy website with a built-in contact form backed by SQLite and an optional OpenAI-powered shop-information chatbot. The website server uses only Python's standard library; there are no packages to install and no database server.

## Run on Windows

Double-click `start.bat`. It starts the site and opens it in your browser at `http://127.0.0.1:8765`. Keep the terminal window open while using the site; press `Ctrl+C` there to stop it.

Python 3 must be available on the computer. The launcher checks for the Windows `py` launcher first, then `python`.

The SQLite database (`kd_medicos.sqlite3`) is created automatically beside `server.py` the first time the server starts. Contact form messages stay on this computer.

## Chat assistant

The floating **Ask KD** button opens a chatbot for the shop's opening hours and practitioner/consultation details. Its only knowledge source is [`data/kd_medicos_info.json`](data/kd_medicos_info.json); the server loads this document and includes it in both the OpenAI system instructions and the user's request context. No search, retrieval service, or vector database is used.

1. Edit the local `.env` file; if starting fresh, copy the settings from `.env.example` into it.
2. Set `OPENAI_API_KEY` to your OpenAI API key. Keep `.env` private: it is excluded by `.gitignore` and the key is only read by the Python server, never sent to the browser.
3. Replace all demo values and `NOT PROVIDED` fields in `data/kd_medicos_info.json` with verified shop and practitioner details. The current hours, consultation schedule, and fee are examples only and are explicitly labeled unverified; practitioner identity and credentials remain unset rather than invented.
4. Restart `start.bat` and use **Ask KD**.

`OPENAI_MODEL` defaults to `gpt-4o-mini` and can be changed to another Chat Completions-compatible model. Chat requests are sent to OpenAI and may incur API charges. Without a configured API key, the chatbot explains how to configure it; API failures are shown in the chat.

The system prompt directs the assistant to use only the shop information document, refuse out-of-scope questions, and refer medical questions to a qualified healthcare professional. Prompt instructions cannot guarantee a language model will never make an unsupported statement; verify chatbot answers and keep the source document accurate.

## Notes

- The site uses pharmacy/healthcare photos hosted by Unsplash and a Google Fonts stylesheet; an internet connection is needed for those remote assets. Each photo has a local illustrated fallback.
- Update shop-specific contact details and product availability in `index.html` when you have them. No address or phone number was supplied, so none has been invented.
- The inquiry form is intended for local use and general questions only. It is not a secure channel for medical or other sensitive information.

## Deploy to Vercel

Upload this project or import the repository in Vercel, then add `OPENAI_API_KEY` and optional `OPENAI_MODEL` environment variables in the Vercel project settings. The chat API uses those server-side variables.

The included SQLite inquiry handler is for the local server only. Vercel serverless functions use an ephemeral filesystem, so deployable inquiry submissions require a persistent database integration before enabling production contact-form storage.
