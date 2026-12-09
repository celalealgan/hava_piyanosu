"""Hava Piyanosu yerel sunucusu.

Klasördeki dosyaları http://localhost:8083/ adresinde yayınlar ve tarayıcıya
dosyaları hafızaya almamasını söyler; böylece güncellemeler hemen görünür.
Çalıştırma:  python3 sunucu.py   (Windows: py sunucu.py)
"""
import http.server
import os
import sys

PORT = 8083
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, *args):  # her istek için satır basma
        pass


try:
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
except OSError:
    print(f"\nHATA: {PORT} portu kullanımda. Hava Piyanosu zaten başka bir pencerede açık olabilir.")
    print("O pencereyi kullanın ya da kapatıp tekrar başlatın.\n")
    sys.exit(1)

print(f"\nHava Piyanosu çalışıyor: http://localhost:{PORT}/")
print("Bu pencereyi KAPATMAYIN. Durdurmak için Ctrl + C.\n")
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\nDurduruldu.")
