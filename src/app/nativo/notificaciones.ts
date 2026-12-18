import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const disponible = Platform.OS !== 'web';

export async function configurarNotificaciones(): Promise<void> {
  if (!disponible) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reportes', {
      name: 'Reportes',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

export async function pedirPermisoNotificaciones(): Promise<boolean> {
  if (!disponible) return false;
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  const nuevo = await Notifications.requestPermissionsAsync();
  return nuevo.granted;
}

export async function notificarReporteGuardado(
  titulo: string,
  pendientes: number
): Promise<void> {
  if (!(await pedirPermisoNotificaciones())) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Reporte guardado 🌱',
      body: `"${titulo}". Tienes ${pendientes} ${
        pendientes === 1 ? 'reporte pendiente' : 'reportes pendientes'
      }.`,
    },
    trigger: null,
  });
}