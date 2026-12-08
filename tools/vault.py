"""Local-only JSON editor helper. Requires cryptography. Use private temp paths outside the repo."""
import base64, getpass, hashlib, json, os, sys
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
def derive(password,salt):
 return AESGCM(hashlib.pbkdf2_hmac("sha256", password, salt, 600000))
def dec(password,raw):
 x=base64.b64decode(raw)
 return json.loads(derive(password,x[:16]).decrypt(x[16:28],x[28:],None))
def enc(password,data,salt):
 iv=os.urandom(12)
 return base64.b64encode(salt+iv+derive(password,salt).encrypt(iv,json.dumps(data,ensure_ascii=False).encode(),None)).decode()
if __name__=="__main__":
 mode,src,out=sys.argv[1:]
 if mode not in ("open","seal"):raise SystemExit("open input.enc /private/data.json OR seal /private/data.json target.enc")
 password=getpass.getpass("Trip password: ").encode()
 if mode=="open":
  if Path(out).resolve().is_relative_to(Path(__file__).resolve().parents[1]):raise SystemExit("Use a destination outside this repository")
  os.umask(0o077)
  with open(out,"x") as f:json.dump(dec(password,Path(src).read_text()),f,ensure_ascii=False,indent=2)
 else:
  ref=Path(out) if Path(out).exists() else Path(__file__).resolve().parents[1]/"data/trip.enc"
  raw=ref.read_text()
  dec(password,raw)
  Path(out).write_text(enc(password,json.loads(Path(src).read_text()),base64.b64decode(raw)[:16]))
