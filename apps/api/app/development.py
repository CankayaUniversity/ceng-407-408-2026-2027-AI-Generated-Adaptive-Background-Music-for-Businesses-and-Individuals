from app import main
from app.core.api import Api
from app.document.router import router as document_router

app = Api()

app.include_router(main.app.router)
app.include_router(document_router)
