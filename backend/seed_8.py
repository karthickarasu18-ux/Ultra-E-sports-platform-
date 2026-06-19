import psycopg2
import uuid

conn = psycopg2.connect("postgresql://postgres:7898@localhost:5432/esports_db")
cur = conn.cursor()

cur.execute("SELECT id, format FROM tournaments WHERE name ILIKE '%BGMI TEST MATCH%' ORDER BY id DESC LIMIT 1;")
row = cur.fetchone()
if not row:
    print("Tournament not found")
    exit()

t_id, t_format = row

cur.execute("SELECT id, username FROM users LIMIT 8;")
users = cur.fetchall()

for u_id, u_name in users:
    team_name = f"{u_name} (Solo)" if t_format == "solo" else f"Team {u_name}"
    
    cur.execute("SELECT id FROM teams WHERE captain_id = %s AND team_name = %s;", (u_id, team_name))
    t_row = cur.fetchone()
    if not t_row:
        team_id = str(uuid.uuid4())
        cur.execute("INSERT INTO teams (id, team_name, captain_id) VALUES (%s, %s, %s);", (team_id, team_name, u_id))
        cur.execute("INSERT INTO team_members (id, team_id, user_id, role) VALUES (%s, %s, %s, 'leader');", (str(uuid.uuid4()), team_id, u_id))
    else:
        team_id = t_row[0]
        
    cur.execute("SELECT id FROM tournament_registrations WHERE tournament_id = %s AND team_id = %s;", (t_id, team_id))
    if not cur.fetchone():
        cur.execute("INSERT INTO tournament_registrations (id, tournament_id, team_id, status) VALUES (%s, %s, %s, 'approved');", (str(uuid.uuid4()), t_id, team_id))

conn.commit()
print("Success")
