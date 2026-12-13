from .auth import bp as auth
from .dashboard import bp as dashboard
from .kiosk import bp as kiosk

blueprints = (auth, dashboard, kiosk)
