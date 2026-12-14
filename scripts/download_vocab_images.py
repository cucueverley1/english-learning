import json, re, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data/vocabulary.json"
OUT = ROOT / "images/vocabulary"
OUT.mkdir(parents=True, exist_ok=True)

words = json.loads(DATA.read_text(encoding="utf-8"))
skip = set("""
a an the i you he she it we they me him her us them
my your his its our their am is are was were be been
do does did have has had can could will would should
may might must not no yes and but or so if in on at
to of for from with by about who what where when why how
""".split())

items = sorted(
    [w for w in words if w.get("level") in ("elementary", "junior")],
    key=lambda w: (0 if w.get("level") == "elementary" else 1,
                   w.get("word", "").lower())
)

done = 0
metadata_file = OUT / "attribution.json"
try:
    metadata = json.loads(metadata_file.read_text(encoding="utf-8"))
except (FileNotFoundError, json.JSONDecodeError):
    metadata = {}
headers = {"User-Agent": "EnglishLearningVocabulary/1.0 (personal educational project)"}

for item in items:
    word = item.get("word", "").strip().lower()
    if not word or word in skip:
        continue

    slug = re.sub(r"[^a-z0-9'-]+", "_", word)
    target = OUT / f"{slug}.jpg"

    if target.exists():
        continue

    if done >= 200:
        break

    params = urllib.parse.urlencode({
        "action": "query",
        "generator": "search",
        "gsrsearch": word,
        "gsrnamespace": 6,
        "gsrlimit": 10,
        "prop": "imageinfo",
        "iiprop": "url|mime|extmetadata",
        "iiurlwidth": 320,
        "format": "json"
    })

    try:
        url = "https://commons.wikimedia.org/w/api.php?" + params
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=20) as response:
            data = json.load(response)

        pages = data.get("query", {}).get("pages", {})
        candidates = sorted(
            pages.values(), key=lambda p: p.get("index", 999)
        )

        selected = None
        for page in candidates:
            info = page.get("imageinfo", [{}])[0]
            if info.get("mime") == "image/jpeg" and info.get("thumburl"):
                selected = (page, info)
                break

        if not selected:
            print(f"略過：{word}（找不到 JPEG 圖片）")
            continue

        page, info = selected
        req = urllib.request.Request(info["thumburl"], headers=headers)
        with urllib.request.urlopen(req, timeout=30) as response:
            content = response.read()

        if len(content) < 1000:
            continue

        target.write_bytes(content)
        ext = info.get("extmetadata", {})

        def field(name):
            return re.sub(r"<[^>]+>", "", ext.get(name, {}).get("value", ""))

        metadata[word] = {
            "title": page["title"],
            "source": info.get("descriptionurl", ""),
            "license": field("LicenseShortName"),
            "artist": field("Artist"),
        }

        done += 1
        print(f"完成 {done}/200：{word}")
        time.sleep(0.4)

    except Exception as e:
        print(f"失敗：{word}：{e}")

(OUT / "attribution.json").write_text(
    json.dumps(metadata, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

print(f"\n本次下載完成：{done} 張")
print(f"圖片位置：{OUT}")
