#!/usr/bin/env bash
# Starts the ROAD.rw backend, loading Gmail credentials from .env.mail if present.
# Put your Gmail App Password in .env.mail (a copy of .env.mail.example), then:  ./run-backend.sh
set -euo pipefail
cd "$(dirname "$0")"

if [ -f .env.mail ]; then
  set -a
  # shellcheck disable=SC1091
  source .env.mail
  set +a
fi

# Gmail shows App Passwords in groups of 4 ("abcd efgh ijkl mnop"). The spaces
# must not reach Spring Boot or Gmail rejects the login with 535 BadCredentials.
if [ -n "${MAIL_PASSWORD:-}" ]; then
  MAIL_PASSWORD="${MAIL_PASSWORD// /}"
  export MAIL_PASSWORD
fi

exec mvn -q -DskipTests spring-boot:run