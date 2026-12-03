#!/usr/bin/env python3
"""Local dev server for the Promo 2027 web portal.

Serves this folder on every network interface so a phone on the same Wi-Fi can open it.
Usage:  python3 serve.py [port]      (default port 8027)
"""
import functools
import http.server
import socket
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8027


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".webmanifest": "application/manifest+json",
        ".webp": "image/webp",
        ".svg": "image/svg+xml",
        ".ttf": "font/ttf",
        ".js": "text/javascript",
    }

    def end_headers(self):
        # Always fetch the latest build while testing on devices.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def lan_ip() -> str:
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # no packet is sent; just picks the LAN interface
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=str(ROOT))
    try:
        httpd = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), handler)
    except OSError as e:
        if e.errno in (48, 98):  # address already in use (macOS / Linux)
            print(f"Port {PORT} is already in use, so the server is probably already running.\n"
                  f"  this Mac:  http://localhost:{PORT}\n  phone:     http://{lan_ip()}:{PORT}\n"
                  f"To use another port: python3 serve.py 8028", flush=True)
            sys.exit(0)
        raise
    with httpd:
        print(f"Promo 2027 running:\n  this Mac:  http://localhost:{PORT}\n  phone:     http://{lan_ip()}:{PORT}", flush=True)
        httpd.serve_forever()
