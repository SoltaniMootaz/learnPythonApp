---
id: logging
title: Logging
---

`print` is for a program's result. `logging` is for messages about what the program does. It has levels and sources, and you can change where messages go without touching the code.

```python run
import logging
import sys

logging.basicConfig(
    level=logging.INFO,
    format="%(levelname)s %(name)s: %(message)s",
    stream=sys.stdout,
    force=True,
)
logger = logging.getLogger("shop.orders")

logger.debug("not shown, below INFO")
logger.info("order %s has %d lines", "A12", 3)
logger.warning("stock is low")
try:
    1 / 0
except ZeroDivisionError:
    logger.exception("could not compute the total")
```

| Level | Use it when |
| --- | --- |
| `DEBUG` | You need details to find a bug |
| `INFO` | Something normal and important happened |
| `WARNING` | Something is odd, but the program goes on. This is the default level |
| `ERROR` | An operation failed |
| `CRITICAL` | The program can't continue |

- In each module, write `logger = logging.getLogger(__name__)`. The dots in the name make a tree: `shop` is the parent of `shop.orders`.
- Pass values as arguments, as in `logger.info("order %s", id)`. The text is built only when the message is shown. Error trackers also group such messages, because the template stays the same.
- `logger.exception(...)` inside `except` logs an `ERROR` with the traceback.
- Never log passwords, tokens or personal data.

## Loggers, handlers and formatters

A **logger** receives a message. **Handlers** send it somewhere: the terminal, a file, a service. A **formatter** makes the text. A message goes to the logger's own handlers, and then **up the tree** to the handlers of its parents. That is why a message appears twice when you add a handler to both `shop` and the root.

```python run
import logging
import sys

root = logging.getLogger()
root.handlers.clear()
handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(logging.Formatter("%(name)s | %(message)s"))
root.addHandler(handler)
root.setLevel(logging.WARNING)

logging.getLogger("shop").setLevel(logging.DEBUG)
logging.getLogger("shop.orders").debug("shown: the level comes from shop")
logging.getLogger("noisy.library").info("hidden: the level comes from the root")
```

Configure logging **once**, where the program starts. A library should only create loggers and never configure them. A larger application uses `logging.config.dictConfig(...)`.

## Structured logs

In production, a program reads your logs before a person does. One JSON object per line makes them easy to search:

```python run
import json
import logging
import sys

class JsonFormatter(logging.Formatter):
    def format(self, record):
        entry = {"level": record.levelname, "logger": record.name, "message": record.getMessage()}
        entry |= getattr(record, "data", {})
        if record.exc_info:
            entry["error"] = self.formatException(record.exc_info)
        return json.dumps(entry)

handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(JsonFormatter())
logger = logging.getLogger("api")
logger.handlers = [handler]
logger.setLevel(logging.INFO)
logger.propagate = False

logger.info("request done", extra={"data": {"path": "/orders", "ms": 12}})
```

`structlog` is a popular library that does this with less code. In a container, write logs to standard output and let the platform collect them.

```quiz logging-args
Why is `logger.debug("user %s", user)` better than `logger.debug(f"user {user}")`?
--- options
- [x] The text is only built if the message is shown
- [ ] f-strings don't work in logging
- [ ] It hides personal data
--- why
With an f-string, Python builds the text before `debug` can decide to drop it. The template also stays the same, so tools can group messages.
```

```quiz logging-twice
Every message of your application appears twice. What is the likely cause?
--- options
- [ ] The level is set too low
- [x] There is a handler on your logger and another one on the root
- [ ] `getLogger` was called twice with the same name
--- why
Messages travel up to the parents' handlers. `getLogger` with the same name always returns the same object, so that is harmless.
```
