---
id: api
title: API
# prettier-ignore
description: CMS Platform has an API
---

CMS Platform includes an extendable API for user-based access and server-to-server capabilities.

## Unified Search

`GET /api/search` searches pages, posts, upcoming calendar events, attachments,
resources, and resource files. Results are ranked together and respect the caller's
visibility permissions. When `CMS_RERANK_MODEL` is configured, queried results are
reranked using the shared cross-encoder model; otherwise the unified search rank is
preserved. Reranking considers 30 candidates by default and returns the best 5.
Callers can change these values with `candidateLimit` (maximum 100) and `resultLimit`
(maximum 30); the result limit cannot exceed the candidate limit. The response
contains `data` and paginated `meta` with type `searchResult`. For reranked
responses, paging metadata describes the returned results as a single page
(`pageIndex` and `totalPages` are 1, and `totalItems` equals `rows`).

| Parameter | Description |
| --- | --- |
| `query` | Full-text search expression. Optional; omit to browse visible results. |
| `tags` | Comma-separated tags; all must match. |
| `region` | Region code, using the configured region tags. |
| `category` | Item category unique ID; restricts results to resources in that category. |
| `page`, `size` | Page number and page size, starting at 1; defaults to 1 and 20. |
| `rerank` | Set to `false` to preserve unified search ordering instead of reranking with the configured model. Defaults to `true`. |
| `candidateLimit`, `resultLimit` | Reranking candidate and returned-result limits; defaults to 30 and 5, with maximums of 100 and 30. |
| `filter` | Repeatable filters, also separable with `\|` in a single parameter. |
| `expand` | Repeatable or comma-separated `details`, `html`, and `text`. |
| `type` | Repeatable or comma-separated `pages`, `resources`, etc. |

Supported filters are `name=Title` (exact title), `name~Title` (title contains),
`uniqueId=item-id` (resource unique ID), `custom.Timing=Week 1` (case-insensitive
exact custom-field value), and `custom.Timing~Week 1,Week 2` (any matching value
in a comma-separated custom field). Custom filters restrict results to resources
with matching custom fields. Invalid filters return HTTP 400.

Each result includes `type`, and when available `category`, `title`, `description`, and `link`. `expand=details`
adds tags, creation and modification timestamps, and `customFields`, an object of
custom-field names to values (resources only; omitted when empty).
`expand=html` adds an escaped search excerpt with `<strong>` match markers;
`expand=text` adds the full document text as `text`, or null when unavailable.
Full document text is not returned unless this expansion is requested.

Example (URL-encode query parameter values when sending requests):

```text
GET /api/search?query=safety&filter=custom.Timing~Week%201,Week%202&expand=details,text
```

## API Example Flow

Demonstrates obtaining an access token (which has an expiration), then using the token to GET `/api/webPages`.

```mermaid
sequenceDiagram
    participant Client
    participant CMS API

    Client->>CMS API: POST /api/oauth2/authorize<br/>Auth: username:password<br/>Header: X-API-Key: <secret_key>
    CMS API-->>Client: 200 OK { access_token, token_type: "bearer", ... }

   Client->>CMS API: GET /api/webPages<br/>Auth: Bearer <access_token><br/>Header: X-API-Key: <secret_key>
   CMS API-->>Client: 200 OK [ { ...webPage }, ... ]
   Client->>CMS API: GET /api/webPages?page=2<br/>Auth: Bearer <access_token><br/>Header: X-API-Key: <secret_key>
   CMS API-->>Client: 200 OK [ { ...webPage }, ... ]
   Note over Client,CMS API: Repeat until paging indicates no more results
```

The JSON response object contains metadata which can be used by the client application:

```json
{
    "data": [
        {
            ...
        }
    ],
    "meta": {
        "pageIndex": 1,
        "rows": 10,
        "totalItems": 719,
        "totalPages": 72,
        "type": "webPage"
    }
}
```

## User-Based JSON API

1. Create an app client in Admin, note the app id and secret key.
2. Make sure the API server is enabled in Site Settings
3. Optionally log the user in and obtain a 'token' for future calls:
   - POST
   - DIGEST AUTHENTICATION
   - REQUEST HEADER (X-API-Key)
4. If a user login is not required, then default access will be demoted to a Guest User
5. Make API calls:
   - GET/POST/PUT/DELETE
   - BEARER TOKEN (optional)
   - REQUEST HEADER (X-API-Key) or URL PARAMETER (key=) for api key

In your application, have the user supply their CMS username and password, then request authorization:

```bash
http -a username:password POST http://localhost:8080/api/oauth2/authorize X-API-Key:<secret_key>
```

When authorization is obtained, the response will include an access token to use.

```json
{
  "access_token": "you-receive-this",
  "expires_in": 2592000,
  "first_name": "First", "last_name": "Last", "name": "First Last",
  "scope": "create", "token_type": "bearer"
}
```

Now calls can be made with the access token:

```bash
http -A bearer -a <access_token> GET http://localhost:8080/api/me X-API-Key:<secret_key>
```

```bash
http -A bearer -a <access_token> GET http://localhost:8080/api/me?key=<secret_key>
```

Calls without a user:

```bash
http GET http://localhost:8080/api/me?key=<secret_key>
```

## API Rate Limiting

The default rate limiting is 900 requests every 15 minutes.

- Standard limits are enforced per app and per app-user token.
- To allow selected API clients to use a higher limit, set the site property `api.rate.limit.lenient.apps`.
- Provide a comma-separated list of app ids or public keys.

Example:

```text
api.rate.limit.lenient.apps=101,public-key-abc123
```

## API Endpoints

Found in the application `rest-services.xml` configuration:

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/oauth2/authorize` | Authenticate and obtain a bearer access token |
| `POST` | `/api/session` | Create a user session |

### User

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/me` | Get the current authenticated user's profile |

### Web Pages & Content

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/webPages` | List all web pages (paginated); supports `?query=a+phrase` and/or `?tags=onboarding,apac` |
| `GET` | `/api/content/{contentUniqueId}` | Get a content block by unique ID |
| `POST` | `/api/webPage` | Create or update a web page (restricted) |

### Collections & Items

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/collections` | List all collections |
| `GET` | `/api/categories/{collectionUniqueId}` | List categories for a collection |
| `GET` | `/api/items/{collectionUniqueId}` | List items in a collection; supports `?category={categoryUniqueId}&query=value` |
| `GET` | `/api/item/{itemUniqueId}` | Get a single item by unique ID |

### Files & Media

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/rawImage/{uri}` | Retrieve an image (binary response) |
| `POST` | `/api/image` | Upload an image (restricted) |
| `POST` | `/api/rawImage` | Upload a raw image (backend) |
| `POST` | `/api/rawFile` | Upload a raw file (backend) |
| `POST` | `/api/rawDataset` | Upload a raw dataset (backend) |
| `POST` | `/api/rawItemFile` | Upload a file associated with an item (restricted) |
| `POST` | `/api/rawModelFile` | Upload `model.onnx` or `tokenizer.json` (up to 700 MB) into a named model folder (admin only) |
