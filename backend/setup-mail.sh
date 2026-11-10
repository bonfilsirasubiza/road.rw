#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [ -f .env.mail ] && grep -qE '^MAIL_PASSWORD=.+' .env.mail; then
  echo "backend/.env.mail is already configured."
  echo "Delete it and re-run this script to change the Gmail account."
  exit 0
fi

echo "ROAD.rw - Gmail (App Password) setup"
echo
echo "  1. Turn on 2-Step Verification: https://myaccount.google.com/security"
echo "  2. Create an App Password:     https://myaccount.google.com/apppasswords"
echo "     (choose 'Mail' and generate the 16-character password)"
echo

read -rp "Gmail address that sends the mail: " MAIL_USER
read -rsp "App Password (16 characters, spaces are removed for you): " MAIL_PW
echo

case "$MAIL_USER" in
  *@*.*) ;;
  *) echo "'$MAIL_USER' is not a valid email address."; exit 1 ;;
esac

MAIL_PW="${MAIL_PW// /}"

if [ "${#MAIL_PW}" -ne 16 ]; then
  echo "A Gmail App Password is 16 characters; got ${#MAIL_PW}."
  echo "Copy it again from https://myaccount.google.com/apppasswords"
  exit 1
fi

umask 077
cat > .env.mail <<EOF
MAIL_ENABLED=true
MAIL_USERNAME=$MAIL_USER
MAIL_PASSWORD=$MAIL_PW
MAIL_FROM_NAME=ROAD.rw
EOF
chmod 600 .env.mail

echo "Wrote backend/.env.mail (read/write only for you)."
echo "Start the backend with: ./run-backend.sh"
