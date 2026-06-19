from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request, Response
from starlette.responses import JSONResponse
import time

class CloudflareSecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Simulate checking Cloudflare headers and rate limits
        client_ip = request.headers.get("CF-Connecting-IP") or request.client.host
        cf_ray = request.headers.get("CF-RAY", "Mock-Ray-ID-12345")
        
        # We can simulate WAF blocking logic here if needed
        # For example, blocking specific user-agents or SQLi patterns
        user_agent = request.headers.get("User-Agent", "")
        if "sqlmap" in user_agent.lower() or "nmap" in user_agent.lower():
            return JSONResponse(status_code=403, content={"detail": "Cloudflare WAF Block: Malicious User-Agent Detected"})

        start_time = time.time()
        response: Response = await call_next(request)
        process_time = time.time() - start_time
        
        # Inject custom CDN/Edge caching headers
        response.headers["X-Process-Time"] = str(process_time)
        response.headers["CF-Cache-Status"] = "DYNAMIC"
        response.headers["CF-RAY"] = cf_ray
        
        return response
