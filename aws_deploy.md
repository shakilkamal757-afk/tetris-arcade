# AWS EC2 Deployment Guide - Cyber Tetris Arcade

Denna guide förklarar steg-för-steg hur du driftsätter detta Tetris-spel på en virtuell server i Amazon Web Services (AWS) EC2. Guiden är skriven för nybörjare och täcker både Docker-metoden (enklast) och den manuella metoden.

---

## 1. Skapa en EC2-instans på AWS
1. Logga in på **AWS Management Console**.
2. Sök efter **EC2** och klicka på **Launch Instance**.
3. **Namn:** Ge din server ett namn, t.ex. `tetris-server`.
4. **OS (Machine Image):** Välj **Ubuntu** (t.ex. Ubuntu Server 22.04 LTS).
5. **Instance Type:** Välj **t2.micro** (ingår i AWS Free Tier).
6. **Key Pair:** Skapa ett nytt nyckelpar (`.pem` för Mac/Linux eller `.ppk` för Windows/PuTTY) och ladda ner det. Du behöver det för att logga in på servern via SSH.
7. **Network Settings (Security Group):**
   * Kryssa i **Allow SSH traffic from** (välj *My IP* eller *Anywhere*).
   * Kryssa i **Allow HTTP traffic from the internet** (Port 80).
   * Klicka på **Launch Instance**.

---

## 2. Konfigurera Security Groups (Brandväggen i AWS)
För att spelarna ska kunna nå din applikation måste port 80 (standard HTTP) vara öppen.
1. Gå till din EC2-lista och klicka på din instans.
2. Gå till fliken **Security** längst ner och klicka på din **Security Group**.
3. Klicka på **Edit inbound rules**.
4. Säkerställ att följande regler finns:
   * **SSH:** Port 22 (din IP eller 0.0.0.0/0)
   * **HTTP:** Port 80 (Källa: `0.0.0.0/0`)
   * *(Valfritt)* **Custom TCP:** Port 5000 (om du vill köra Flask direkt på port 5000 istället för att mappa till port 80). Källa: `0.0.0.0/0`.
5. Klicka på **Save rules**.

---

## 3. Anslut till servern via SSH
Öppna din terminal (eller PuTTY på Windows) och kör följande kommando (ersätt `din-nyckel.pem` och `din-ec2-ip` med dina faktiska uppgifter):

```bash
chmod 400 din-nyckel.pem
ssh -i "din-nyckel.pem" ubuntu@ec2-din-public-ip.compute-1.amazonaws.com
```

---

## 4. Driftsättning med Docker (Rekommenderad metod)
Docker paketerar spelet och dess python-server i en isolerad container, vilket gör att det startar direkt utan att du manuellt behöver installera Python och databaser på servern.

### Steg A: Installera Docker på EC2
Uppdatera paketlistan och installera Docker:
```bash
sudo apt-get update
sudo apt-get install -y docker.io
sudo systemctl start docker
sudo systemctl enable docker
# Lägg till din användare till docker-gruppen så du slipper skriva sudo varje gång
sudo usermod -aG docker ubuntu
```
*Logga ut från SSH (`exit`) och anslut igen för att behörigheten ska laddas om.*

### Steg B: Ladda upp koden till servern
Du kan antingen ladda upp dina filer till GitHub och göra en `git clone` på servern, eller ladda upp dem direkt från din dator via SCP:
```bash
# Exempel på uppladdning med SCP från din lokala dator:
scp -i "din-nyckel.pem" -r ./tetris-arcade ubuntu@din-ec2-ip:/home/ubuntu/
```

### Steg C: Bygg och kör Docker-containern
1. Gå in i projektkatalogen på din EC2:
   ```bash
   cd /home/ubuntu/tetris-arcade
   ```
2. Bygg Docker-imagen:
   ```bash
   docker build -t tetris-arcade .
   ```
3. Kör containern och mappa port 5000 i containern till port 80 (HTTP) på servern:
   ```bash
   docker run -d -p 80:5000 --restart always --name tetris-app tetris-arcade
   ```

Nu är ditt spel live! Öppna din webbläsare och skriv in din EC2-instans **Public IPv4 address** (t.ex. `http://54.210.32.11`).

---

## 5. Driftsättning utan Docker (Manuell metod)
Om du vill visa läraren en klassisk Python/Nginx-uppsättning kan du följa dessa steg.

### Steg A: Installera Python och beroenden
```bash
sudo apt-get update
sudo apt-get install -y python3-pip python3-venv git
```

### Steg B: Ställ in virtuell miljö och starta Flask
1. Skapa en virtuell miljö i projektkatalogen:
   ```bash
   cd /home/ubuntu/tetris-arcade
   python3 -m venv venv
   source venv/bin/activate
   ```
2. Installera beroenden:
   ```bash
   pip install -r requirements.txt
   ```
3. Kör applikationen i bakgrunden med gunicorn:
   ```bash
   gunicorn -w 1 -b 0.0.0.0:5000 app:app --daemon
   ```

### Steg C: Konfigurera Nginx som reverse proxy (Port 80 -> 5000)
1. Installera Nginx:
   ```bash
   sudo apt-get install -y nginx
   ```
2. Redigera standardkonfigurationen:
   ```bash
   sudo nano /etc/nginx/sites-available/default
   ```
3. Byt ut innehållet i `location /` blocket till:
   ```nginx
   location / {
       proxy_pass http://127.0.0.1:5000;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   }
   ```
4. Spara och avsluta (Ctrl+O, Enter, Ctrl+X).
5. Testa och starta om Nginx:
   ```bash
   sudo nginx -t
   sudo systemctl restart nginx
   ```

Nu kan spelarna nå applikationen på port 80 och Nginx skickar trafiken internt vidare till din Flask-app.
Databasen `scores.db` skapas automatiskt i projektkatalogen och sparar alla high-scores permanent.
