---
layout: page
permalink: /repositories/
title: Repositories
description: Open-source projects, research tools, and GitHub achievements.
nav: true
nav_order: 4
---

{% if site.data.repositories.github_users %}
## GitHub Profile

<div class="github-users-grid">
  {% for user in site.data.repositories.github_users %}
    {% include repository/repo_user.liquid username=user %}
  {% endfor %}
</div>

{% if site.repo_trophies.enabled %}
## GitHub Trophies

{% for user in site.data.repositories.github_users %}
{% if site.data.repositories.github_users.size > 1 %}
    <h4>{{ user }}</h4>
{% endif %}
  <div class="github-trophies-wrapper">
    {% include repository/repo_trophies.liquid username=user %}
  </div>
{% endfor %}
{% endif %}
{% endif %}

{% if site.data.repositories.github_repos %}
## GitHub Repositories

<div class="github-repos-grid" data-max-lines="{{ site.data.repositories.repo_description_lines_max | default: 3 }}">
  {% for repo in site.data.repositories.github_repos %}
    {% include repository/repo.liquid repository=repo %}
  {% endfor %}
</div>
{% endif %}

<script defer src="{{ '/assets/js/github_repos.js' | relative_url }}"></script>
