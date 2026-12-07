# DevTrack – Full-Stack Project Management Application

A full-stack project management application designed to manage projects, track tasks, and organize team workflows.

## Live Application

- **Frontend:** https://dev-track-ten-tau.vercel.app/
- **Backend API:** https://devtrack-ba0c8.containers.snapdeploy.app
- **GitHub Repository:** https://github.com/BharathT23/DevTrack

## Tech Stack

**Frontend**
- React.js
- JavaScript
- HTML5
- CSS3
- Vite

**Backend**
- Java 21
- Spring Boot
- Spring Data JPA
- Hibernate
- Spring Security
- JWT Authentication
- Maven

**Database**
- TiDB Cloud (MySQL-compatible)

**Tools & Deployment**
- Git and GitHub
- Postman
- MySQL Workbench
- Vercel
- SnapDeploy

## Features

- User registration and login
- JWT-based authentication
- Role-based access control (Admin and Employee)
- Project creation and management
- Task creation and management
- Task status and priority management
- RESTful API integration
- Dashboard with project and task statistics

## Project Structure

```text
DevTrack/
├── backend/
│   └── src/
│       └── main/
│           ├── java/
│           └── resources/
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
└── README.md
```

## Running Locally

### 1. Clone the repository

```bash
git clone https://github.com/BharathT23/DevTrack.git
cd DevTrack
```

### 2. Run the Backend

Configure your database connection and required environment variables.

Navigate to the backend:

```bash
cd backend
```

Run using Maven Wrapper:

```bash
./mvnw spring-boot:run
```

On Windows:

```powershell
.\mvnw.cmd spring-boot:run
```

Backend runs on port 8080 by default.

### 3. Run the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend development server runs at the URL provided by Vite, usually http://localhost:5173.

## API Testing

Backend REST APIs were tested using Postman, including authentication, project management, and task management endpoints.

## Deployment

- Frontend deployed using Vercel.
- Backend deployed using SnapDeploy.
- Database hosted on TiDB Cloud.

## Author

**Bharath Kumar**

GitHub: https://github.com/BharathT23