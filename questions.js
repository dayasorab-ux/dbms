const QUESTIONS = {
  python: [
    {
      id: "py_1",
      text: "Explain the difference between a list and a tuple in Python. When would you use one over the other?",
      keywords: ["mutable", "immutable", "brackets", "parentheses", "modify", "change", "performance", "speed", "memory"],
      sampleAnswer: "Lists are mutable, meaning their elements can be changed, added, or removed after creation, and are defined using square brackets []. Tuples are immutable, meaning they cannot be modified after creation, and are defined using parentheses (). You should use tuples for fixed data collections (which is safer and faster) and lists for collections that need dynamic changes."
    },
    {
      id: "py_2",
      text: "What are decorators in Python and how do they work?",
      keywords: ["decorator", "wrapper", "function", "modify", "behavior", "extend", "@", "arguments", "return"],
      sampleAnswer: "Decorators are a tool in Python used to modify or extend the behavior of a function or class without permanently changing its source code. They wrap another function and are applied using the '@decorator_name' syntax above the target function definition."
    },
    {
      id: "py_3",
      text: "Explain Python's memory management and how the garbage collector works.",
      keywords: ["reference counting", "garbage collection", "memory", "allocation", "cycle", "leak", "sys.getrefcount", "gc"],
      sampleAnswer: "Python uses automatic memory management based on reference counting and a generational garbage collector. When an object's reference count drops to zero, it is immediately deallocated. The garbage collector handles reference cycles (where objects reference each other but are otherwise unreachable)."
    }
  ],
  sql: [
    {
      id: "sql_1",
      text: "What is the difference between INNER JOIN, LEFT JOIN, and RIGHT JOIN in SQL?",
      keywords: ["inner join", "left join", "right join", "match", "rows", "null", "all rows", "left table", "right table"],
      sampleAnswer: "INNER JOIN returns only rows that have matching values in both tables. LEFT JOIN returns all rows from the left table, and the matched rows from the right table (filling with NULL if no match). RIGHT JOIN returns all rows from the right table, and matched rows from the left table."
    },
    {
      id: "sql_2",
      text: "What is an index in SQL, and what are the pros and cons of using them?",
      keywords: ["index", "speed", "faster", "query", "select", "insert", "update", "slow", "overhead", "write", "storage"],
      sampleAnswer: "An index is a database structure that speeds up search queries on a table. The primary pro is faster SELECT queries. The cons are that indexes take up additional storage space and slow down write operations (INSERT, UPDATE, DELETE) because the index must be updated as well."
    },
    {
      id: "sql_3",
      text: "What is database normalization and why is it important?",
      keywords: ["normalize", "redundancy", "duplicate", "anomaly", "1nf", "2nf", "3nf", "relationship", "integrity"],
      sampleAnswer: "Database normalization is the process of organizing database tables to minimize data redundancy and dependency anomalies (insertion, update, and deletion anomalies). It involves dividing large tables into smaller ones and defining relationships, typically up to Third Normal Form (3NF)."
    }
  ],
  "machine learning": [
    {
      id: "ml_1",
      text: "Explain the difference between overfitting and underfitting in ML, and how to prevent them.",
      keywords: ["overfitting", "underfitting", "variance", "bias", "noise", "generalize", "regularization", "dropout", "cross-validation", "more data"],
      sampleAnswer: "Overfitting occurs when a model learns the training data too well, including its noise, resulting in high variance and poor generalization on new data. Underfitting occurs when the model is too simple to capture the underlying trend, resulting in high bias. Overfitting is prevented by regularization, cross-validation, pruning, or getting more training data. Underfitting is solved by increasing model complexity or feature engineering."
    },
    {
      id: "ml_2",
      text: "What is the difference between supervised and unsupervised learning?",
      keywords: ["supervised", "unsupervised", "labeled", "unlabeled", "regression", "classification", "clustering", "association", "labels"],
      sampleAnswer: "Supervised learning uses labeled training data, where the model learns a mapping from inputs to known outputs (e.g., classification, regression). Unsupervised learning works with unlabeled data, aiming to discover hidden patterns, groupings, or structures directly from the input features (e.g., clustering, PCA)."
    },
    {
      id: "ml_3",
      text: "What is the purpose of a validation set and cross-validation in training a model?",
      keywords: ["validation", "test", "hyperparameter", "overfitting", "fold", "split", "estimate", "performance"],
      sampleAnswer: "A validation set is used to tune model hyperparameters and prevent overfitting during the training phase. Cross-validation (like K-Fold) splits the dataset into multiple subsets, training and validating the model multiple times to get a more reliable estimate of how well the model generalizes to unseen data."
    }
  ],
  flask: [
    {
      id: "flask_1",
      text: "What is application context and request context in Flask?",
      keywords: ["context", "request", "application", "g", "current_app", "session", "thread", "local", "lifecycle"],
      sampleAnswer: "Flask uses contexts to make certain variables globally accessible within a thread or request. The Request Context keeps track of request-level data (like 'request' and 'session'). The Application Context tracks application-level data (like 'current_app' and 'g'). They are created and torn down dynamically during the lifecycle of an HTTP request."
    },
    {
      id: "flask_2",
      text: "How do you handle database sessions and connections in Flask to prevent leaks?",
      keywords: ["session", "close", "teardown", "sqlalchemy", "db.session.remove", "connection pool", "context manager"],
      sampleAnswer: "Database sessions should be scoped to the request lifetime. Using Flask-SQLAlchemy, this is handled automatically. In raw sqlite/MySQL, we use Flask's '@app.teardown_appcontext' hook to automatically close the database connection or return it to the connection pool when the request completes."
    }
  ],
  html: [
    {
      id: "html_1",
      text: "What is semantic HTML and why should we use it?",
      keywords: ["semantic", "meaning", "seo", "accessibility", "screen reader", "header", "footer", "article", "section", "nav"],
      sampleAnswer: "Semantic HTML uses tags that convey the meaning and structure of the content (e.g., <header>, <nav>, <article>, <section>, <footer>) rather than just presentation (e.g., <div>, <span>). It is crucial for SEO, accessibility (screen readers), and code readability."
    },
    {
      id: "html_2",
      text: "Explain the difference between localStorage, sessionStorage, and cookies.",
      keywords: ["localstorage", "sessionstorage", "cookies", "expiry", "size", "http", "server", "domain", "persist"],
      sampleAnswer: "localStorage persists data with no expiration date until cleared. sessionStorage stores data only for the duration of the page session (tab lifetime). Cookies are smaller (4KB), have customizable expiration dates, and are sent back and forth to the server with every HTTP request, making them suitable for session tokens."
    }
  ],
  css: [
    {
      id: "css_1",
      text: "Explain the CSS Box Model. What does box-sizing: border-box do?",
      keywords: ["box model", "margin", "border", "padding", "content", "width", "height", "border-box", "content-box"],
      sampleAnswer: "The CSS Box Model consists of content, padding, border, and margin. By default (content-box), width and height only apply to the content area. Setting 'box-sizing: border-box' includes padding and border in the element's total width and height, making layout sizing much more intuitive."
    },
    {
      id: "css_2",
      text: "What is the difference between Flexbox and Grid layouts in CSS?",
      keywords: ["flexbox", "grid", "one-dimensional", "two-dimensional", "row", "column", "align", "track"],
      sampleAnswer: "Flexbox is a one-dimensional layout model, designed for laying out items in a single row or column. Grid is a two-dimensional layout model, designed for laying out items in both columns and rows simultaneously, allowing for complex grid structures."
    }
  ],
  javascript: [
    {
      id: "js_1",
      text: "Explain event delegation in JavaScript and why it is useful.",
      keywords: ["delegation", "bubble", "parent", "target", "listener", "performance", "dynamic", "event"],
      sampleAnswer: "Event delegation is a technique where a single event listener is added to a parent element to manage events for all current and future child elements. It works because of event bubbling. This is useful for performance (fewer event handlers) and automatically handles dynamically added child elements."
    },
    {
      id: "js_2",
      text: "What is a closure in JavaScript? Give a practical use case.",
      keywords: ["closure", "lexical scope", "outer function", "inner function", "private variables", "state", "retain"],
      sampleAnswer: "A closure is a feature in JavaScript where an inner function has access to the outer (enclosing) function's variables, even after the outer function has returned. A practical use case is creating private variables or factory functions that maintain state."
    },
    {
      id: "js_3",
      text: "What is the event loop in JavaScript and how does it handle asynchronous code?",
      keywords: ["event loop", "call stack", "callback queue", "microtask", "macrotask", "promise", "non-blocking", "single threaded"],
      sampleAnswer: "JavaScript is single-threaded, using an event loop to handle asynchronous execution. Synchronous code runs on the Call Stack. Asynchronous callbacks (from setTimeouts or Promises) are placed in Task/Microtask queues. When the stack is empty, the Event Loop pushes the next callback in queue onto the stack for execution."
    }
  ],
  general: [
    {
      id: "gen_1",
      text: "What is the difference between a compiler and an interpreter?",
      keywords: ["compile", "interpret", "machine code", "line by line", "source code", "bytecode", "speed", "execution"],
      sampleAnswer: "A compiler translates the entire source code into machine code/executables before running the program, leading to faster execution but longer startup times (e.g. C++). An interpreter translates and executes the code line-by-line during runtime, leading to faster development but slower execution (e.g. Python)."
    },
    {
      id: "gen_2",
      text: "What is Git, and what are the benefits of using branch workflows?",
      keywords: ["git", "version control", "branch", "merge", "conflict", "collaboration", "history", "isolated", "features"],
      sampleAnswer: "Git is a distributed version control system. Branch workflows (like Git Flow) allow developers to work on features or bug fixes in isolated workspaces without disturbing the main code branch. This reduces conflicts, facilitates code review, and helps maintain a stable release cycle."
    },
    {
      id: "gen_3",
      text: "Explain the difference between a database table index and a primary key.",
      keywords: ["primary key", "unique", "not null", "identify", "index", "speed", "search", "constraint"],
      sampleAnswer: "A primary key is a column (or columns) that uniquely identifies each row in a table; it cannot be null and must be unique. An index is a performance-tuning structure created to speed up search queries on specific columns. A primary key automatically creates a unique index, but you can have many other non-unique indexes on a table."
    }
  ]
};

module.exports = QUESTIONS;
