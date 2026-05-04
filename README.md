# SwapSkillX— Full Working P2P Version

This version keeps the original UI style and upgrades the project from a basic LMS into a peer-to-peer skill exchange platform.

## Stack
- Frontend: React + Vite
- Backend: Django + Django REST Framework + JWT
- Database: SQLite by default

## Working features
- Auth: register, login, profile
- LMS flow: mentor skills, lessons, enrollments, reviews, favorites
- Peer-to-peer flow:
  - My Skills (offer / learn)
  - Recommended Matches
  - Swap Requests (send, accept, reject)
  - Active Swaps
  - Session Scheduling
  - Credits Wallet
  - Swap Chat
  - Dashboard summary with live swap graph

## Run backend
```bash
cd server
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

## Run frontend
```bash
cd client
npm install
npm run dev
```

## Open
- Frontend: http://localhost:5173
- Backend: http://127.0.0.1:8000

## How to test the new swap flow
1. Register user A
2. Register user B in another browser or incognito window
3. In **My Skills**:
   - User A adds `React` as offer and `Figma` as learn
   - User B adds `Figma` as offer and `React` as learn
4. Open **Recommended Matches** and send a request
5. Login as the other user and open **Swap Requests**
6. Accept the request
7. Open **Active Swaps** and schedule a session
8. Open **Swap Chat** and send messages
9. Open **Credits Wallet** to see points updated
10. Open **Dashboard** to see graph and stats update

## Credit logic used
- New user gets 5 welcome credits
- When a swap request is accepted:
  - requester spends 1 credit
  - accepter earns 1 credit
- When a swap/session is completed:
  - both users earn 1 credit

## Important note
This project is implemented to stay student-friendly and easy to explain in a demo or viva. It uses polling for chat refresh, not WebSockets.
