```mermaid
flowchart TD
    A[Abrir EcoReporte] --> B{¿Sesión válida en SQLite + SecureStore?}
    B -- Sí --> C[Ir a Reportes]
    B -- No / Vencida --> D[Ir a Login]
    D --> E[Ingresar correo y contraseña]
    E --> F{¿Credenciales correctas?}
    F -- No --> G[Incrementar intentos / Bloquear al 3.er fallo]
    F -- Sí --> H[Crear sesión y guardar token]
    H --> C
```