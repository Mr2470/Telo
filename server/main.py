import uvicorn


if __name__ == "__main__":
    uvicorn.run("src.api_tutorial2.app:app", reload=True, port=8080, host="0.0.0.0")

