# Contract (planned) — raiton.fetch

Status: PLANNED. Milestone: M5. Specs: Fetch Standard.

- Responsibility: Fetch algorithm, navigation, HTTP cache, redirects.
- Inputs/outputs/errors/ownership/lifetimes: to be specified before implementation (§12.4); this stub records status only and grants no API.
- Dependencies: see `ARCHITECTURE.md` pipeline.
- Required before promotion: spec analysis, WPT test identification, contract approval (ADR if boundaries change), unit/property tests, performance baseline, memory budget.

## Slice 146 implemented subset
- `http_request(method, url, headers, body)` -> `Response` over `std.sys.Net.connect` / `std.sys.Dns`.
- Status/headers/status text; `Content-Length` or `Transfer-Encoding: chunked`; 301/302/303/307/308 redirects (max 5, POST->GET on 301/302/303).
- Needs `{ std.sys.Net, std.sys.Dns }`, fails `{ std.sys.IoError, FetchError }`; plain `http://` only.
