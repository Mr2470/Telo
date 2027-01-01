HOW TO RUN BACKEND

1. clone the project
2. go into /server
3. create a virtual environment in python
4. source .venv/bin/activate
5. pip install -r requirements.txt
6. Copy `.env.example` to `.env` and configure the JWT and SMTP settings.
7. Set `SUPERADMIN_USERNAME` to an existing verified account and restart the server.
8. python3 main.py
