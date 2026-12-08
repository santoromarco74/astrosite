"""Prepara un caricamento FTP che invia solo i file cambiati del sito.

Uso:
  python3 scripts/deploy_diff.py dist vecchio.json nuovo.json comandi.lftp [--completo]

- Calcola l'impronta SHA-256 di ogni file in `dist` e la scrive in `nuovo.json`.
- Confronta con `vecchio.json` (l'elenco caricato sul server dall'ultima pubblicazione).
  Se il file non esiste si carica tutto e non si cancella nulla (primo giro). Se esiste ma è
  illeggibile o contiene percorsi non ammessi, lo script si ferma con errore senza toccare nulla.
- Scrive in `comandi.lftp` i comandi per lftp, da eseguire dopo `cd` nella cartella del sito:
  1. crea le cartelle che servono;
  2. carica i file nuovi o cambiati: prima immagini, stili e script, poi le pagine HTML,
     così una pagina nuova non punta mai a file non ancora arrivati;
  3. cancella i file tolti dal sito;
  4. solo alla fine carica il nuovo elenco (.deploy-manifest.json).
  Se il caricamento si interrompe, l'elenco sul server resta il vecchio e al giro dopo si
  ricaricano le differenze e si ripetono le cancellazioni: non si perde nulla.

Cancella SOLO file che compaiono nel vecchio elenco, con percorsi relativi puliti e mai dentro le
cartelle protette (.well-known, cgi-bin, clone, live, commenti): quelle e i file messi a mano non
vengono mai toccati. Se il sito costruito contiene file in una cartella protetta, si ferma.

Con --completo carica tutti i file anche se non sono cambiati (utile se sul server qualcosa
è stato cancellato a mano).
"""
import hashlib
import json
import os
import sys

NOME_ELENCO = ".deploy-manifest.json"
ULTIMI = (".html", ".xml", ".txt", ".webmanifest")
PROTETTE = (".well-known", "cgi-bin", "clone", "live", "commenti")


def percorso_ammesso(p):
    """Percorso relativo pulito, fuori dalle cartelle protette e diverso dall'elenco stesso."""
    if not isinstance(p, str) or not p or p.startswith("/") or "\\" in p:
        return False
    parti = p.split("/")
    if any(x in ("", ".", "..") for x in parti):
        return False
    if parti[0] in PROTETTE or p == NOME_ELENCO:
        return False
    return not any(c in p for c in '"\n\r')


def impronte(cartella):
    risultato = {}
    for radice, _cartelle, file in os.walk(cartella):
        for nome in file:
            percorso = os.path.join(radice, nome)
            relativo = os.path.relpath(percorso, cartella).replace(os.sep, "/")
            h = hashlib.sha256()
            with open(percorso, "rb") as f:
                for blocco in iter(lambda: f.read(1 << 20), b""):
                    h.update(blocco)
            risultato[relativo] = h.hexdigest()
    return risultato


def leggi_vecchio(percorso):
    """None se il file non esiste (primo giro); errore se esiste ma non è valido."""
    if not os.path.exists(percorso):
        return None
    try:
        with open(percorso, encoding="utf-8") as f:
            dati = json.load(f)
    except (OSError, ValueError) as e:
        raise SystemExit(f"Elenco sul server illeggibile ({e}): fermo tutto. "
                         "Per ripartire da zero cancellalo a mano dal server.")
    file = dati.get("file") if isinstance(dati, dict) else None
    if not isinstance(file, dict):
        raise SystemExit("Elenco sul server senza la chiave 'file': fermo tutto.")
    cattivi = [p for p in file if not percorso_ammesso(p)]
    if cattivi:
        raise SystemExit(f"Elenco sul server con percorsi non ammessi, fermo tutto: {cattivi[:5]}")
    return file


def q(testo):
    if any(c in testo for c in '"\n\r\\'):
        raise SystemExit(f"Nome di file non ammesso: {testo!r}")
    return f'"{testo}"'


def main(argv):
    completo = "--completo" in argv
    argomenti = [a for a in argv if a != "--completo"]
    if len(argomenti) != 4:
        raise SystemExit(__doc__)
    dist, vecchio_json, nuovo_json, comandi = argomenti
    dist = dist.rstrip("/")

    nuovo = impronte(dist)
    vietati = [p for p in nuovo if not percorso_ammesso(p)]
    if vietati:
        raise SystemExit(f"File non ammessi in {dist} (cartelle protette o nomi strani): {vietati[:5]}")
    vecchio = leggi_vecchio(vecchio_json)
    primo_giro = vecchio is None
    if primo_giro:
        vecchio = {}

    da_caricare = sorted(p for p, h in nuovo.items() if completo or vecchio.get(p) != h)
    da_caricare.sort(key=lambda p: p.endswith(ULTIMI))  # pagine per ultime
    da_cancellare = [] if primo_giro else sorted(p for p in vecchio if p not in nuovo)

    cartelle = sorted({os.path.dirname(p) for p in da_caricare} - {""})

    with open(nuovo_json, "w", encoding="utf-8") as f:
        json.dump({"file": nuovo}, f, ensure_ascii=False, indent=0, sort_keys=True)

    righe = [f"mkdir -p -f {q(c)}" for c in cartelle]
    righe += [f"put {q(dist + '/' + p)} -o {q(p)}" for p in da_caricare]
    righe += [f"rm -f -- {q(p)}" for p in da_cancellare]
    righe.append(f"put {q(nuovo_json)} -o {q(NOME_ELENCO)}")
    with open(comandi, "w", encoding="utf-8") as f:
        f.write("\n".join(righe) + "\n")

    stato = "primo giro: carico tutto, nessuna cancellazione" if primo_giro else (
        "completo: carico tutto" if completo else "solo differenze")
    print(f"File nel sito: {len(nuovo)} · da caricare: {len(da_caricare)} · "
          f"da cancellare: {len(da_cancellare)} ({stato})")
    for p in da_caricare[:50]:
        print(f"  + {p}")
    for p in da_cancellare[:50]:
        print(f"  - {p}")


if __name__ == "__main__":
    main(sys.argv[1:])
