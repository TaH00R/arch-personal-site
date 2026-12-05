(function () {
  "use strict";

  const DATA = window.TAHOOR_DATA || {};

  function renderRows(container, items) {
    if (!container) return;
    container.innerHTML = "";

    (items || []).forEach((item) => {
      const li = document.createElement("li");
      li.className = "row";
      li.innerHTML =
        '<span class="dot" aria-hidden="true"></span>' +
        '<div><div class="row-title"></div><div class="row-sub"></div></div>';

      li.querySelector(".row-title").textContent = item.name || "";
      li.querySelector(".row-sub").textContent = item.description || "";
      container.appendChild(li);
    });
  }

  function renderSocials(container) {
    if (!container) return;
    container.innerHTML = "";

    (DATA.socials || []).forEach((social) => {
      const a = document.createElement("a");
      a.className = "icon";
      a.href = social.url;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", social.name);

      const icon = document.createElement("i");
      icon.className = "fa-brands " + social.icon;
      a.appendChild(icon);
      container.appendChild(a);
    });
  }

  function renderAbout(container, paragraphs) {
    if (!container) return;
    container.innerHTML = "";

    (paragraphs || []).forEach((text) => {
      const p = document.createElement("p");
      p.className = "out";
      p.textContent = text;
      container.appendChild(p);
    });
  }

  function renderSiteValues() {
    const site = DATA.site || {};
    const values = {
      ...site,
      system: [site.os, site.architecture].filter(Boolean).join(" "),
    };

    document.querySelectorAll("[data-site]").forEach((element) => {
      const value = values[element.dataset.site];
      element.textContent = Array.isArray(value)
        ? value.join(" · ")
        : value ?? "";
    });

    if (site.name) {
      document.querySelectorAll(".panel-brand, [data-site-owner]").forEach((element) => {
        element.textContent = site.name;
      });
    }

    if (site.name && site.hostname) {
      const prompt = `${site.name}@${site.hostname}`;
      document.querySelectorAll(".term-titlebar .term-title > b, .fi-head, .prompt > .p-loc, .cmd-line > .p-loc")
        .forEach((element) => { element.textContent = prompt; });
    }

    const github = DATA.socials?.find((social) => social.name === "github");
    if (github) {
      document.querySelectorAll("[data-site-owner]").forEach((element) => {
        element.href = github.url;
      });
    }
  }

  function init() {
    renderRows(
      document.querySelector('[data-content="projects"]'),
      DATA.projects
    );

    renderRows(
      document.querySelector('[data-content="skills"]'),
      DATA.skills
    );

    renderSocials(
      document.querySelector('[data-content="socials"]')
    );

    renderAbout(
      document.querySelector('[data-content="about-short"]'),
      DATA.about?.short
    );

    renderAbout(
      document.querySelector('[data-content="about-long"]'),
      DATA.about?.long
    );

    renderSiteValues();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
