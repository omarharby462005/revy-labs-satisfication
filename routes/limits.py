"""Shared rolling limits for the single threaded-worker deployment."""

from collections import deque
from threading import Lock
import time
from flask import abort

limits = {"login": deque(), "submit": deque(), "progress": deque()}
lock = Lock()


def limit(key, maximum):
    with lock:
        now = time.monotonic()
        queue = limits[key]
        while queue and queue[0] <= now - 60:
            queue.popleft()
        if len(queue) >= maximum:
            abort(429)
        queue.append(now)
