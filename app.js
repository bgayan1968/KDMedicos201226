"use strict";

document.documentElement.classList.add("motion-ready");

const menuButton = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuButton && navLinks) {
  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    navLinks.classList.toggle("is-open", !isOpen);
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Open navigation");
      navLinks.classList.remove("is-open");
    });
  });
}

const images = document.querySelectorAll(".image-frame img");
images.forEach((image) => {
  image.addEventListener("error", () => {
    image.classList.add("image-failed");
    image.setAttribute("aria-hidden", "true");
  }, { once: true });
});

const form = document.querySelector("#contact-form");
const status = document.querySelector("#form-status");

if (form && status) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "";
    status.classList.remove("is-error");

    const values = Object.fromEntries(new FormData(form).entries());
    if (!String(values.email || "").trim() && !String(values.phone || "").trim()) {
      status.textContent = "Please add an email address or phone number so we can reply.";
      status.classList.add("is-error");
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.setAttribute("aria-busy", "true");

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values)
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "We couldn't send your message. Please try again.");
      }
      form.reset();
      status.textContent = "Thanks for reaching out. Your message was received.";
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Something went wrong. Please try again.";
      status.classList.add("is-error");
    } finally {
      submitButton.disabled = false;
      submitButton.removeAttribute("aria-busy");
    }
  });
}

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());

const chatToggle = document.querySelector("#chat-toggle");
const chatPanel = document.querySelector("#chat-panel");
const chatClose = document.querySelector("#chat-close");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const chatMessages = document.querySelector("#chat-messages");

function setChatOpen(isOpen) {
  if (!chatToggle || !chatPanel) return;
  chatPanel.hidden = !isOpen;
  chatToggle.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) chatInput?.focus();
  else chatToggle.focus();
}

function appendChatMessage(message, kind) {
  if (!chatMessages) return;
  const element = document.createElement("p");
  element.className = "chat-message " + kind;
  element.textContent = message;
  chatMessages.append(element);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return element;
}

if (chatToggle && chatPanel && chatClose && chatForm && chatInput && chatMessages) {
  chatToggle.addEventListener("click", () => {
    setChatOpen(chatPanel.hidden);
  });
  chatClose.addEventListener("click", () => setChatOpen(false));

  chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = chatInput.value.trim();
    if (!message) return;

    appendChatMessage(message, "user");
    chatInput.value = "";
    chatInput.disabled = true;
    const submitButton = chatForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    const pending = appendChatMessage("Checking the published shop information…", "assistant");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The chat assistant is temporarily unavailable.");
      pending.textContent = result.answer;
    } catch (error) {
      pending.textContent = error instanceof Error ? error.message : "The chat assistant is temporarily unavailable.";
      pending.classList.add("error");
    } finally {
      chatInput.disabled = false;
      submitButton.disabled = false;
      chatInput.focus();
    }
  });
}
