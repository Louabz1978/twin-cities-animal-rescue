"use strict";

const pets = ["Pip", "Maple"];
const interests = ["volunteer", "foster", "adopt"];
const favoriteKey = "tcar.favorites";
const interestKey = "tcar.interest";

// Storage can be unavailable in a private browser or an embedded preview.
function readValue(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveValue(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function loadFavorites() {
  const names = (readValue(favoriteKey) || "").split(",");
  return pets.filter(name => names.includes(name));
}

function setupPets() {
  const panel = document.querySelector("#shortlist");
  const link = panel.querySelector("a");
  const buttons = document.querySelectorAll("[data-pet]");
  let favorites = loadFavorites();

  function showFavorites(stored = true) {
    for (const button of buttons) {
      const name = button.dataset.pet;
      const saved = favorites.includes(name);
      button.hidden = false;
      button.setAttribute("aria-pressed", String(saved));
      button.textContent = saved ? "Remove " + name : "Save " + name;
    }
    const summary = favorites.length
      ? "Saved pets (" + favorites.length + ") — " + favorites.join(" and ")
      : "Save a pet to ask about later.";
    document.querySelector("#saved").textContent = stored
      ? summary : "Storage unavailable. Changes apply only on this page.";
    link.hidden = !stored || favorites.length === 0;
  }

  function togglePet(name) {
    if (favorites.includes(name)) {
      favorites = favorites.filter(pet => pet !== name);
    } else {
      favorites = pets.filter(pet => pet === name || favorites.includes(pet));
    }
    showFavorites(saveValue(favoriteKey, favorites.join(",")));
  }

  panel.hidden = false;
  buttons.forEach(button => button.addEventListener("click", () => togglePet(button.dataset.pet)));
  showFavorites();
  window.addEventListener("pageshow", () => {
    favorites = loadFavorites();
    showFavorites();
  });
}

function setupInterest(form) {
  const select = form.querySelector("#interest");
  const note = form.querySelector("#remember");
  const topic = new URLSearchParams(location.search).get("topic");
  const names = topic === "saved" ? loadFavorites() : pets.filter(name => name === topic);
  const previous = readValue(interestKey);

  // A specific request takes priority over an earlier preference.
  if (names.length) {
    select.value = "adopt";
    form.querySelector("#message").value = "I would like to meet " + names.join(" and ") + ". When could I visit?";
  } else if (interests.includes(topic)) {
    select.value = topic;
  } else if (interests.includes(previous)) {
    select.value = previous;
    note.hidden = false;
    note.textContent = "Your last choice was restored from this browser.";
  }

  select.addEventListener("change", () => {
    note.hidden = false;
    if (!saveValue(interestKey, select.value)) {
      note.textContent = "This browser could not save your choice.";
    } else {
      note.textContent = select.value ? "Choice saved on this browser." : "Saved choice cleared.";
    }
  });
}

const requiredMessages = {
  name: "Enter your full name.",
  email: "Enter your email address.",
  interest: "Choose how you would like to help.",
  times: "Tell us when you are available.",
  pets: "Describe your pet experience or enter none.",
  message: "Write a short message for the rescue."
};

function validateField(field) {
  const value = field.value.trim();
  let error = "";
  if (!value) {
    error = requiredMessages[field.id];
  } else if (field.id === "email" && (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
    error = "Use an email address like alex@example.org.";
  } else if (field.id === "message" && value.length < 10) {
    error = "Write at least 10 characters.";
  }
  document.getElementById(field.id + "-error").textContent = error;
  field.setAttribute("aria-invalid", String(Boolean(error)));
  return !error;
}

function setupValidation(form) {
  const fields = form.querySelectorAll("input, textarea, select");
  const success = form.querySelector(".valid");
  success.hidden = true;
  for (const field of fields) {
    const feedback = document.createElement("p");
    feedback.className = "error";
    feedback.id = field.id + "-error";
    feedback.setAttribute("aria-live", "polite");
    field.after(feedback);
    field.setAttribute("aria-describedby", feedback.id);
    field.addEventListener("input", () => {
      success.hidden = true;
      if (field.hasAttribute("aria-invalid")) validateField(field);
    });
  }

  form.addEventListener("submit", event => {
    event.preventDefault(); // This practice form has no server destination.
    let firstError = null;
    for (const field of fields) {
      if (!validateField(field) && !firstError) firstError = field;
    }
    success.hidden = Boolean(firstError);
    if (firstError) firstError.focus();
    else success.scrollIntoView({block: "nearest"});
  });
  form.noValidate = true;
}

if (document.querySelector("#shortlist")) setupPets();
const contactForm = document.querySelector("form");
if (contactForm) {
  setupInterest(contactForm);
  setupValidation(contactForm);
}
