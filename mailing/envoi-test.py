"""Envoie un mail test d'une campagne via le compte Resend dédié d'Infini Mouv.

Usage : TEST_TO=<adresse> [TEST_NAME=<prénom>] [CAMPAGNE=noel-2026] [FICHIER=email.html] [SUJET=...] python3 mailing/envoi-test.py
Le destinataire est lu dans TEST_TO (jamais écrit dans le code). La clé est lue dans mailing/.env.local
(RESEND_INFINIMOUV_KEY, clé d'envoi seule, fichier ignoré par git).
"""
import json, os, sys, urllib.error, urllib.request
from pathlib import Path

ICI = Path(__file__).resolve().parent
to = os.environ.get("TEST_TO")
if not to:
    sys.exit("TEST_TO manquant")
campagne = os.environ.get("CAMPAGNE", "noel-2026")
key = [l.split("=", 1)[1].strip().strip('"') for l in open(ICI / ".env.local") if l.startswith("RESEND_INFINIMOUV_KEY")][0]
html = (ICI / campagne / os.environ.get("FICHIER", "email.html")).read_text(encoding="utf-8")
html = html.replace("{{{FIRST_NAME|à vous}}}", os.environ.get("TEST_NAME", "Benjamin"))
html = html.replace("{{{RESEND_UNSUBSCRIBE_URL}}}", "https://infini-mouv.fr")
body = {
    "from": "Infini Mouv <offres@infini-mouv.fr>",
    "to": [to],
    "reply_to": "agde@infini-mouv.fr",
    "subject": "[TEST] " + os.environ.get("SUJET", "Un cadeau santé pour Noël : offrez la salle"),
    "html": html,
}
req = urllib.request.Request(
    "https://api.resend.com/emails",
    data=json.dumps(body).encode(),
    headers={"Authorization": "Bearer " + key, "Content-Type": "application/json", "User-Agent": "mailing-test"},
)
try:
    print(urllib.request.urlopen(req).read().decode())
except urllib.error.HTTPError as e:
    sys.exit(f"Refus Resend {e.code} : {e.read().decode()}")
