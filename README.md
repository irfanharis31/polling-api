# Real-Time Polling API

This project is a simple REST API for a real-time polling system.  
Users can create polls, view poll results, and cast votes. Each user is allowed to vote only once per poll.

The goal of this project is to demonstrate clean API design, sensible database modeling, and enforcing business rules in a reliable way.


## What this project does

- Allows creation of polls with multiple options
- Returns poll details along with live vote counts
- Allows users to vote on a poll
- Prevents the same user from voting more than once on the same poll

This API does not include authentication. Users are identified by a simple `user_id` string, as required by the assignment.


## Technology used

- Node.js
- Express.js
- SQLite (using better-sqlite3)

SQLite is used for simplicity and reliability. All critical constraints are enforced at the database level instead of relying only on application logic.


## How the request flow works

1. A client (curl, Postman, or a frontend app) sends an HTTP request to the API.
2. Express receives the request and parses the JSON body.
3. The request is matched to the appropriate route.
4. The route handler validates the input.
5. The server interacts with the SQLite database.
6. The database either returns data or enforces constraints.
7. A JSON response is sent back to the client.

For voting, the database itself ensures that a user cannot vote more than once on the same poll.


## Database design

The database consists of three tables:

`polls`  Stores poll questions.
`options`  Stores options belonging to a poll.
`votes`  Stores votes along with the user identifier.

A UNIQUE constraint is applied on `(poll_id, user_id)` in the `votes` table.  
This guarantees that a user can only vote once per poll, even if multiple requests are sent at the same time.


## One vote per user logic

The “one vote per user” rule is enforced at the database level instead of through in-memory checks.

When a vote is cast:
- The API attempts to insert a row into the `votes` table.
- If the user has not voted before, the insert succeeds.
- If the user has already voted on that poll, the database rejects the insert due to the UNIQUE constraint.
- The API catches this error and returns a clear message to the client.

This approach ensures correctness and avoids race conditions.
