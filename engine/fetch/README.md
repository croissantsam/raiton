# fetch — raiton.fetch

Fetch algorithm, navigation, HTTP cache, redirects.

Status: **PARTIAL** (milestone M5, slice 146). `http.blood` implements HTTP/1.1 request/response/headers/status, Content-Length and chunked bodies, and redirects over a real TCP socket. Cookies, cache, TLS, streaming and Fetch integration remain planned.

Slice 147: DOM `fetch()` queues real HTTP requests; `raiton.javascript.Vm.fetch_drive_pending` executes them through `http_request` and resolves JavaScript promises.
