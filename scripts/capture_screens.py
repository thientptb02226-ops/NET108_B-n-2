import subprocess
import time
import os
import shutil

EDGE_PATH = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
OUTPUT_DIR = r"C:\Users\LEGION Y7000\.gemini\antigravity\brain\14431589-8b4c-49dd-9955-2b14504b14ac"
DOCS_ASSETS_DIR = r"C:\Net108Khai\docs\06-design\assets"

screens = [
    ("net108_screen_danhmuc.png", "http://localhost:3001/category", 1280, 920),
    ("net108_screen_sanpham.png", "http://localhost:3001/product", 1280, 920),
    ("net108_screen_trolyai.png", "http://localhost:3001/assistant", 1280, 880),
]

for filename, url, width, height in screens:
    out_path = os.path.join(OUTPUT_DIR, filename)
    cmd = [
        EDGE_PATH,
        "--headless=new",
        "--disable-gpu",
        f"--window-size={width},{height}",
        f"--screenshot={out_path}",
        url
    ]
    print(f"Capturing {filename} from {url}...")
    try:
        subprocess.run(cmd, timeout=15, check=True)
        if os.path.exists(out_path):
            size = os.path.getsize(out_path)
            print(f"Saved {out_path} ({size} bytes)")
            # Also copy to docs/06-design/assets/ for permanent documentation
            doc_dest = os.path.join(DOCS_ASSETS_DIR, filename)
            shutil.copyfile(out_path, doc_dest)
            print(f"Copied to {doc_dest}")
    except Exception as e:
        print(f"Failed {filename}: {e}")

print("All screenshots captured and copied successfully.")
