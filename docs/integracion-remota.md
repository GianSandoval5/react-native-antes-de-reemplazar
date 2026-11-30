# Sustituir MobileLab por un backend de producción

La app depende de `RepairRepository`; `App.tsx` inyecta `MobileLabRepairRepository`. No existe servicio cloud, cuenta ni sincronización remota conectada.

1. Implementa `RepairRepository` con HTTPS y DTO versionado.
2. Conserva identificadores y añade idempotencia/control de concurrencia.
3. Si agregas cuentas, define identidad, autorización por propietario, almacenamiento seguro y pruebas 401/403/renovación.
4. Protege notas y posibles adjuntos con cifrado, retención, borrado, rate limiting y observabilidad.
5. Cambia la inyección en `App.tsx`; dominio y presentación permanecen desacoplados.

No expongas MobileLab a Internet: es un sandbox local de desarrollo y CI.
