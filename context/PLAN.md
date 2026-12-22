# Python and AI learning app: plan

Version of 22 December 2026. The big project is a suggestion and can still change.

## Summary

The path is Python, a LeetCode list, FastAPI, the AI tools, and then one big project that uses all of them. There are 23 subjects, and no time estimates: you move on when you can do what a subject lists.

- **Python:** you learn the subjects in the app and practise them on 68 LeetCode problems. There are no Python projects.
- **AI tools:** eight of the nine subjects end with a standalone mini project in its own repository.
- **Vector database:** Qdrant, with pgvector as a comparison.
- **Big project:** one application at the end that joins FastAPI, Qdrant, MCP, LangChain and LangGraph.

## Part 1: Python

Ten subjects cover the language as it is used at work. Each one goes quickly over what you know from other languages and slowly over what is different in Python.

### 1. Setup and tools

- Python versions, the interpreter, the REPL, scripts and `python -m`
- uv: installing Python, creating a project, adding dependencies, the lock file
- Virtual environments, `site-packages` and why one environment holds one version of a package
- `pyproject.toml`, scripts and dependency groups
- ruff for linting and formatting, and PEP 8 naming
- Reading a traceback, `breakpoint()`, the pdb commands and debugging in VS Code

### 2. Core language and data model

- Names and objects, assignment, `is` and `==`, and how arguments are passed
- Mutable and immutable types, aliasing, shallow and deep copies
- Integers, floats, `Decimal`, `//`, `%`, `divmod` and rounding
- Truthiness, `and`/`or` return values, chained comparisons and `None`
- Strings, f-string formatting, string methods, Unicode, `bytes` and encodings
- Lists, tuples, indexing, slicing and sorting with `key`
- Dicts, sets, hashability, ordering and merging
- Unpacking, star expressions, `enumerate` and `zip`
- List, dict and set comprehensions
- `for`/`else`, `while`, the `:=` operator and `match` patterns

### 3. Functions

- Positional, keyword, default, `*args` and `**kwargs` parameters
- Positional-only (`/`) and keyword-only (`*`) parameters
- The mutable default argument bug
- Scope rules (local, enclosing, global, built-in), `global` and `nonlocal`
- Closures and late binding in loops
- Functions as values, `lambda`, `functools.partial` and `reduce`
- Decorators: plain, with arguments, stacked, and `functools.wraps`
- Caching with `functools.cache` and `lru_cache`
- Docstrings and annotations

### 4. Collections, iterators and generators

- The cost of each operation on lists, dicts, sets and deques
- `Counter`, `defaultdict`, `deque`, `namedtuple` and `ChainMap`
- `heapq` and `bisect`
- The iterator protocol: `__iter__`, `__next__` and `StopIteration`
- Generator functions, `yield`, `yield from` and generator expressions
- Lazy pipelines and memory use
- `itertools`: `chain`, `islice`, `groupby`, `product`, `combinations`, `accumulate`, `pairwise` and `batched`

### 5. Classes and objects

- Attributes on the class and on the instance, `self` and `__init__`
- Instance, class and static methods
- Properties, and why Python has no getters and setters by default
- Special methods: `__repr__`, `__eq__`, `__hash__`, `__lt__`, `__len__`, `__getitem__`, `__contains__`, `__call__`
- Inheritance, `super()`, multiple inheritance and the method resolution order
- Composition and mixins
- Abstract base classes and `typing.Protocol`
- Dataclasses: `field`, `frozen`, `slots`, ordering
- `Enum` and `StrEnum`
- How attribute lookup works: `__dict__`, `__slots__`, `__getattr__` and descriptors
- `__new__`, `__init_subclass__` and what a metaclass is

### 6. Errors, files and packages

- `try`, `except`, `else`, `finally`, and which exceptions to catch
- Custom exceptions, `raise ... from`, and exception groups with `except*`
- Context managers: `with`, `__enter__`, `__exit__` and `contextlib`
- `pathlib`, reading and writing text and binary files
- JSON, CSV, environment variables and `datetime` with time zones
- `logging`: levels, handlers and structure
- Modules, packages, `__init__.py`, absolute and relative imports, circular imports
- `if __name__ == "__main__"`, `argparse` and building a wheel

### 7. Type hints

- Built-in generics, unions with `|`, `Any` and `object`
- `Literal`, `Final`, `TypedDict`, `Annotated` and `NewType`
- `Callable`, `Iterable`, `Sequence`, `Mapping`, and when to accept which
- Generic functions and classes with the `def f[T]` syntax, bounds and `Self`
- Protocols, and structural against nominal typing
- Narrowing, `TypeGuard`, `TypeIs`, `assert_never` and overloads
- Running a type checker on a project, and what hints do at run time

### 8. Testing with pytest

- Test discovery, plain `assert` and `pytest.raises`
- Fixtures: scope, `yield` cleanup, `conftest.py`, `tmp_path` and `monkeypatch`
- `parametrize`, marks and running a subset
- `unittest.mock`: `Mock`, `AsyncMock`, `patch`, and patching where a name is used
- Testing async code
- Coverage, property-based tests with Hypothesis, and what not to test

### 9. Concurrency

- Work limited by I/O and work limited by the CPU
- The GIL, what it protects, and the free-threaded build of Python
- Threads, `Lock`, `Condition`, `Semaphore`, `Event` and `Queue`
- `concurrent.futures` with thread and process pools
- Processes, pickling and shared memory
- asyncio: the event loop, coroutines, tasks and `await`
- `TaskGroup`, timeouts, cancellation, semaphores and `asyncio.Queue`
- Async iterators, async context managers and `asyncio.to_thread`
- The usual async bugs: a blocking call, a forgotten `await`, a lost task

### 10. How Python works, and performance

- Bytecode, the CPython interpreter and the optional JIT compiler
- Reference counting, the garbage collector, `weakref` and memory leaks
- Measuring with `timeit`, `cProfile` and `tracemalloc`
- Common speedups, and when to use NumPy or native code
- New in 3.14: deferred evaluation of annotations, template strings, subinterpreters
- New in [3.15](https://docs.python.org/3.15/whatsnew/3.15.html): `lazy` imports, `frozendict`, `sentinel`, UTF-8 by default

## LeetCode list

Work through these 68 problems after Part 1, from top to bottom: 15 are easy, 51 medium and 2 hard. Each group names the Python tools to practise with it. Problem names and levels were checked against [this index of LeetCode problems](https://github.com/doocs/leetcode), which marks none of them as subscriber-only.

### Arrays and hashing

Practise `dict`, `set`, `Counter`, `defaultdict`, `enumerate` and `itertools.accumulate`.

- [ ] [1. Two Sum](https://leetcode.com/problems/two-sum/) (easy)
- [ ] [217. Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) (easy)
- [ ] [242. Valid Anagram](https://leetcode.com/problems/valid-anagram/) (easy)
- [ ] [49. Group Anagrams](https://leetcode.com/problems/group-anagrams/) (medium)
- [ ] [347. Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) (medium)
- [ ] [238. Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) (medium)
- [ ] [128. Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) (medium)
- [ ] [560. Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) (medium)
- [ ] [36. Valid Sudoku](https://leetcode.com/problems/valid-sudoku/) (medium)

### Two pointers

Practise string methods, slicing, tuple swaps and sorting.

- [ ] [125. Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) (easy)
- [ ] [167. Two Sum II - Input Array Is Sorted](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) (medium)
- [ ] [15. 3Sum](https://leetcode.com/problems/3sum/) (medium)
- [ ] [11. Container With Most Water](https://leetcode.com/problems/container-with-most-water/) (medium)
- [ ] [189. Rotate Array](https://leetcode.com/problems/rotate-array/) (medium)

### Sliding window

Practise `Counter` arithmetic, sets and `min`/`max` while you loop.

- [ ] [121. Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) (easy)
- [ ] [3. Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) (medium)
- [ ] [567. Permutation in String](https://leetcode.com/problems/permutation-in-string/) (medium)
- [ ] [424. Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) (medium)
- [ ] [76. Minimum Window Substring](https://leetcode.com/problems/minimum-window-substring/) (hard)

### Stack

Practise a list as a stack, dict dispatch and `match`.

- [ ] [20. Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) (easy)
- [ ] [155. Min Stack](https://leetcode.com/problems/min-stack/) (medium)
- [ ] [150. Evaluate Reverse Polish Notation](https://leetcode.com/problems/evaluate-reverse-polish-notation/) (medium)
- [ ] [739. Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) (medium)

### Binary search

Write the search by hand first, then again with `bisect` and its `key` argument.

- [ ] [704. Binary Search](https://leetcode.com/problems/binary-search/) (easy)
- [ ] [74. Search a 2D Matrix](https://leetcode.com/problems/search-a-2d-matrix/) (medium)
- [ ] [875. Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) (medium)
- [ ] [153. Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/) (medium)
- [ ] [33. Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) (medium)

### Linked lists

Practise names, references and multiple assignment.

- [ ] [206. Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) (easy)
- [ ] [21. Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) (easy)
- [ ] [141. Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) (easy)
- [ ] [19. Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) (medium)
- [ ] [143. Reorder List](https://leetcode.com/problems/reorder-list/) (medium)

### Trees

Practise recursion, `deque`, and generators with `yield from`.

- [ ] [226. Invert Binary Tree](https://leetcode.com/problems/invert-binary-tree/) (easy)
- [ ] [104. Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) (easy)
- [ ] [102. Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) (medium)
- [ ] [98. Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/) (medium)
- [ ] [230. Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) (medium)
- [ ] [236. Lowest Common Ancestor of a Binary Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/) (medium)

### Heaps

Practise `heapq`, tuples as priorities, and `heapq.merge`.

- [ ] [703. Kth Largest Element in a Stream](https://leetcode.com/problems/kth-largest-element-in-a-stream/) (easy)
- [ ] [215. Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) (medium)
- [ ] [973. K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/) (medium)
- [ ] [23. Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) (hard)

### Graphs

Practise `deque`, sets of tuples, `defaultdict(list)` and `graphlib`.

- [ ] [200. Number of Islands](https://leetcode.com/problems/number-of-islands/) (medium)
- [ ] [133. Clone Graph](https://leetcode.com/problems/clone-graph/) (medium)
- [ ] [994. Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) (medium)
- [ ] [207. Course Schedule](https://leetcode.com/problems/course-schedule/) (medium)

### Backtracking

Practise generators and copies of lists, then compare with `itertools`.

- [ ] [78. Subsets](https://leetcode.com/problems/subsets/) (medium)
- [ ] [46. Permutations](https://leetcode.com/problems/permutations/) (medium)
- [ ] [39. Combination Sum](https://leetcode.com/problems/combination-sum/) (medium)
- [ ] [79. Word Search](https://leetcode.com/problems/word-search/) (medium)

### Intervals and greedy

Practise sorting with `key` and unpacking in loops.

- [ ] [56. Merge Intervals](https://leetcode.com/problems/merge-intervals/) (medium)
- [ ] [57. Insert Interval](https://leetcode.com/problems/insert-interval/) (medium)
- [ ] [53. Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) (medium)
- [ ] [55. Jump Game](https://leetcode.com/problems/jump-game/) (medium)

### Dynamic programming

Solve each one with `functools.cache` first, then with a table.

- [ ] [70. Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) (easy)
- [ ] [198. House Robber](https://leetcode.com/problems/house-robber/) (medium)
- [ ] [322. Coin Change](https://leetcode.com/problems/coin-change/) (medium)
- [ ] [300. Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/) (medium)
- [ ] [139. Word Break](https://leetcode.com/problems/word-break/) (medium)
- [ ] [1143. Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/) (medium)

### Classes and iterators

Practise special methods, `OrderedDict` and the iterator protocol.

- [ ] [146. LRU Cache](https://leetcode.com/problems/lru-cache/) (medium)
- [ ] [208. Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/) (medium)
- [ ] [380. Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/) (medium)
- [ ] [341. Flatten Nested List Iterator](https://leetcode.com/problems/flatten-nested-list-iterator/) (medium)

### Threads

Practise `Event`, `Semaphore` and `Condition`.

- [ ] [1114. Print in Order](https://leetcode.com/problems/print-in-order/) (easy)
- [ ] [1115. Print FooBar Alternately](https://leetcode.com/problems/print-foobar-alternately/) (medium)
- [ ] [1195. Fizz Buzz Multithreaded](https://leetcode.com/problems/fizz-buzz-multithreaded/) (medium)

## Part 2: FastAPI

Four subjects take you from a first route to a deployed service. This part has exercises but no project, because you use FastAPI in the big project.

### 11. Routes, validation and Pydantic

- ASGI, Uvicorn, and how a request moves through FastAPI
- Path, query, header, cookie and body parameters, declared with `Annotated`
- Pydantic models: fields, constraints, defaults, nested models and unions
- Validators, computed fields, serialization, aliases and strict mode
- Response models, status codes and hiding private fields
- Forms, file uploads, streaming responses and server-sent events
- The generated OpenAPI schema and docs pages
- `async def` and `def` routes, and what each does to the server

### 12. Database

- PostgreSQL with async SQLAlchemy 2: engine, session, models and relationships
- Queries: `select`, joins, eager and lazy loading, and the N+1 problem
- Transactions, isolation, constraints and concurrent updates
- One session per request, and connection pools
- Alembic migrations: autogenerate, review, upgrade and downgrade
- Separate database models and API schemas
- Pagination, filtering and indexes

### 13. Structure, security and errors

- Dependencies with `Depends`: nesting, caching, `yield` cleanup and overrides
- `APIRouter`, project layout, and settings with `pydantic-settings`
- Password hashing, OAuth2 bearer tokens, JWT, refresh and expiry
- Roles and per-object permission checks
- Exception handlers and one consistent error format
- Middleware, CORS, rate limits and request IDs
- Lifespan events, background tasks, and when you need a real job queue
- WebSockets

### 14. Testing and deployment

- `TestClient`, async tests with HTTPX, dependency overrides and a test database
- Structured logs, health checks, metrics and tracing with OpenTelemetry
- A small, safe Docker image built with uv, and Docker Compose for local services
- Workers, graceful shutdown, timeouts and proxies
- Continuous integration with GitHub Actions: lint, types, tests, build
- Deploying with migrations and secrets

## Part 3: AI tools

Nine subjects go from a single model call to agents that you can test and trust. The mini projects don't depend on each other, so each one is a complete repository that you can show.

### 15. Models and their APIs

- Tokens, context windows, sampling, and why answers vary
- Choosing a model by quality, speed and price
- Messages, system prompts, conversation state and stop reasons
- Streaming to a terminal and through FastAPI
- Structured output checked with Pydantic
- Tool calling: schemas, the call loop, parallel calls and errors
- Images and documents as input
- Thinking and effort settings
- Prompt caching, batches, rate limits, retries, timeouts and cost tracking

**Mini project:** a command-line assistant that streams answers, calls three tools you wrote, and prints the cost of each conversation. It uses the model's API with no framework.

### 16. Prompt engineering

This subject follows Anthropic's [prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/use-xml-tags), and compares them with how other models behave.

- Defining success first: a test set and a score before you edit a prompt
- Clear and direct instructions, and giving the reason behind them
- Examples: how many, how varied, and how they can mislead
- Structure with XML tags or headings, roles and system prompts
- Long inputs: where to put documents, and asking for quotes as evidence
- Controlling format and length, and structured output instead of begging for JSON
- Reasoning: when to let the model think, and when it wastes tokens
- Chaining prompts, and draft, review and refine loops
- Prompts for tools and agents: tool descriptions, when to act, when to ask
- Context engineering: what to include, summarize, retrieve or drop
- Reducing made-up answers, and letting the model say it doesn't know
- Prompt injection, and keeping instructions apart from untrusted data
- Versioning prompts, templates and regression tests

**Mini project:** a prompt lab. It runs several versions of a prompt over a test set, scores them, and shows which version wins, at what cost.

### 17. Embeddings and Qdrant

[Qdrant](https://qdrant.tech/llms/develop.txt) is the vector database for this course. It is open source, runs on your computer with Docker, and handles filtering and hybrid search well. The alternative is pgvector, which is [the simpler choice when your data is already in PostgreSQL](https://encore.dev/articles/best-vector-databases), so you learn when to pick each.

- What an embedding is, choosing a model, dimensions and normalization
- Cosine, dot product and Euclidean distance
- Exact and approximate search, how an HNSW index works, and measuring recall
- Collections, points, payloads, batches, updates and deletes
- Filtering with payload indexes, and separating tenants
- Sparse vectors, BM25, and hybrid search with fusion
- Reranking and multivectors
- Quantization, storage on disk, snapshots and scaling
- The same search in pgvector, compared on speed, recall and effort

**Mini project:** a semantic search engine over a few thousand documents, with filters and hybrid search, and a report on its recall and speed.

### 18. Retrieval-augmented generation (RAG)

- When to use RAG, and when a long context or a plain query is better
- Loading and cleaning PDF, HTML, Markdown and code
- Chunking by size, structure and meaning, with overlap and metadata
- Rewriting a question, splitting it, and routing it to the right source
- Building the context, citing sources, and refusing when the evidence is missing
- Keeping the index up to date, and respecting who may read what
- Letting an agent decide what to search for
- Measuring retrieval and answers separately

**Mini project:** a question-and-answer service over one product's documentation. Every answer cites its source, and it says so when the documents don't contain the answer.

### 19. Model Context Protocol (MCP)

This uses [version 2 of the Python SDK](https://py.sdk.modelcontextprotocol.io/whats-new/), where `FastMCP` is now `MCPServer`. Many older tutorials no longer run.

- What problem MCP solves, and hosts, clients and servers
- Tools: naming, schemas, descriptions, structured results and errors
- Resources, URI templates and prompts
- Context, progress, lifespan and dependencies
- Asking the user for input during a call
- Local servers over stdio, and remote servers over HTTP
- Mounting a server in a FastAPI app
- Authorization with OAuth for remote servers
- Writing a client, and connecting your server to Claude Code and VS Code
- Testing in memory, and debugging with the MCP Inspector
- Security: untrusted servers, tool poisoning, narrow permissions and confirmation

**Mini project:** an MCP server for a service you use every day, such as GitHub issues or your notes, with tools, resources and tests. It works in Claude Code, first over stdio and then over HTTP.

### 20. LangChain

- What LangChain adds to a plain API call, and when to skip it
- Chat models, messages, content blocks and switching provider
- Agents with `create_agent`, tools and the agent loop
- Structured output and streaming
- Short-term memory, and trimming or summarizing it
- [Built-in middleware](https://docs.langchain.com/oss/python/langchain/middleware/built-in.md): retries, fallbacks, call limits, summarization, personal data and human approval
- Writing your own middleware
- Retrievers, and the Qdrant integration
- Using MCP servers as tools
- Testing an agent with fake models

**Mini project:** a research agent that searches, reads and writes a short report with sources. Middleware limits its cost and retries its failures.

### 21. LangGraph

[LangChain's agents are built on LangGraph](https://docs.langchain.com/oss/python/concepts/products). You use LangGraph directly when you want to control each step.

- [The graph API](https://docs.langchain.com/oss/python/langgraph/graph-api): state, nodes, edges, reducers and message state
- Conditional edges, `Command`, loops and recursion limits
- Parallel branches and map-reduce with `Send`
- [Persistence](https://docs.langchain.com/oss/python/langgraph/persistence.md): threads, checkpoints and PostgreSQL storage
- Interrupts, human approval and resuming
- Time travel and debugging an old run
- Long-term memory with a store
- Streaming state, tokens and progress
- Subgraphs, and patterns with several agents: supervisor, handoff and router
- Durable execution, retries and steps that are safe to repeat
- The functional API
- Serving a graph from FastAPI

**Mini project:** a support-ticket agent. It classifies a ticket, looks up information, drafts a reply, waits for a person to approve it, and continues after a restart.

### 22. Evaluation, tracing and safety

- Building a test set from real failures
- Checks in code, model judges, and checking the judge against people
- Evaluating single steps, whole runs and tool choice
- Tracing with LangSmith and OpenTelemetry
- Regression tests in continuous integration, and monitoring in production
- Prompt injection, data leaks, excessive permissions and sandboxing
- Guardrails, approvals, budgets and audit logs

**Mini project:** an evaluation tool that runs a test set against any agent with an HTTP endpoint. It scores the results, tries prompt-injection attacks, and fails the build when quality drops.

### 23. Other AI tools

This is an overview with small examples and no mini project. The goal is to know what each tool is for.

- Deep Agents, for long tasks with planning, files and subagents
- Claude Agent SDK, for building on the agent behind Claude Code
- Pydantic AI and LlamaIndex, compared with LangChain
- Ollama and vLLM, for running open models yourself
- Hugging Face, for finding models and datasets
- Fine-tuning: what it solves, and why prompting and RAG come first

## The big project

The suggested project is a **job search assistant**: it finds roles that fit you, explains why, and prepares applications for you to approve. Any other idea works if it needs all the parts below.

| Part | What it does |
| --- | --- |
| FastAPI and PostgreSQL | Accounts, saved jobs, applications and their status |
| Qdrant | Hybrid search over job posts and your own experience |
| RAG | Answers about a company or role, with sources |
| LangGraph | The workflow: search, compare, draft, wait for approval, record |
| LangChain | Models, tools and middleware inside the workflow's steps |
| MCP | A server that lets Claude Code use your saved jobs and applications |
| Prompt engineering | Versioned prompts, each with its own test set |
| Evaluation | Quality and injection tests that run on every change |
| Deployment | Docker, continuous integration, tracing and a cost limit |

It is finished when it is deployed, its tests and evaluations pass, and its README explains the design and its limits. It never sends an application by itself.

## The app

Claude builds a web app that teaches these 23 subjects. Each subject has detailed lessons, Python examples that you can run on the page, short questions, and notes that compare Python with a language you know.

- Part 1 ends with the LeetCode list, where you tick off problems.
- Each AI subject ends with the brief for its mini project and a list of what it must do.
- FastAPI and AI code runs on your computer, because [sockets and threads don't work in the browser version of Python](https://pyodide.org/en/stable/usage/wasm-constraints.html).
- Lessons use Python 3.14 and point out what is new in 3.15.

## Open questions

- [ ] Is the job search assistant the right big project, or do you have another idea?
- [ ] Which language should the lessons compare Python with? The plan assumes TypeScript or JavaScript.
- [ ] Which model will you use for the AI part? The plan assumes Claude's API, which is paid by use.
