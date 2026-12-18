import { Tabs } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { Text } from 'react-native';

import { Colores } from '@/constants/colores';
import { migrarBaseDeDatos } from '@/db/database';

async function inicializarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  try {
    await migrarBaseDeDatos(db);
  } catch (error) {
    console.error('Error al inicializar o migrar la base de datos:', error);
    throw error;
  }
}

export default function RootLayout() {
  return (
    <SQLiteProvider
      databaseName="ecoreporte.db"
      onInit={inicializarBaseDeDatos}
    >
      <Tabs
        screenOptions={{
          headerStyle: {
            backgroundColor: Colores.primario,
          },
          headerTintColor: '#FFFFFF',
          tabBarActiveTintColor: Colores.primario,
          tabBarInactiveTintColor: Colores.textoSuave,
        }}
      >
        {/* Pantalla principal */}
        <Tabs.Screen
          name="index"
          options={{
            title: 'Reportes',
            tabBarIcon: ({ color }) => (
              <Text style={{ fontSize: 20, color }}>📋</Text>
            ),
          }}
        />

        {/* Perfil del usuario */}
        <Tabs.Screen
          name="perfil"
          options={{
            title: 'Mi perfil',
            tabBarIcon: ({ color }) => (
              <Text style={{ fontSize: 20, color }}>👤</Text>
            ),
          }}
        />

        {/* Detalle de reportes */}
        <Tabs.Screen
          name="reporte/[id]"
          options={{
            href: null,
            title: 'Detalle del reporte',
          }}
        />

        {/* Inicio de sesión */}
        <Tabs.Screen
          name="login"
          options={{
            href: null,
            headerShown: false,
          }}
        />

        {/* Registro */}
        <Tabs.Screen
          name="registro"
          options={{
            href: null,
            headerShown: false,
          }}
        />
      </Tabs>
    </SQLiteProvider>
  );
}