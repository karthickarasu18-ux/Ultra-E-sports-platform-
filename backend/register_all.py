import psycopg2
import uuid

conn = psycopg2.connect("postgresql://postgres:7898@localhost:5432/esports_db")
cur = conn.cursor()

cur.execute("SELECT id FROM tournaments WHERE name = 'BGMI MI world cup';")
row = cur.fetchone()
if not row:
    t_id = str(uuid.uuid4())
    cur.execute("INSERT INTO tournaments (id, name, game, max_teams, prize_pool, status) VALUES (%s, 'BGMI MI world cup', 'BGMI', 100, 100000, 'upcoming');", (t_id,))
else:
    t_id = row[0]

cur.execute("SELECT id, username FROM users;")
users = cur.fetchall()

for u_id, u_name in users:
    cur.execute("SELECT team_id FROM team_members WHERE user_id = %s;", (u_id,))
    t_row = cur.fetchone()
    if not t_row:
        team_id = str(uuid.uuid4())
        cur.execute("INSERT INTO teams (id, team_name, captain_id) VALUES (%s, %s, %s);", (team_id, f"Team {u_name}", u_id))
        cur.execute("INSERT INTO team_members (id, team_id, user_id, role) VALUES (%s, %s, %s, 'leader');", (str(uuid.uuid4()), team_id, u_id))
    else:
        team_id = t_row[0]
        
    cur.execute("SELECT id FROM tournament_registrations WHERE tournament_id = %s AND team_id = %s;", (t_id, team_id))
    if not cur.fetchone():
        cur.execute("INSERT INTO tournament_registrations (id, tournament_id, team_id, status) VALUES (%s, %s, %s, 'approved');", (str(uuid.uuid4()), t_id, team_id))

conn.commit()
print("Success")
