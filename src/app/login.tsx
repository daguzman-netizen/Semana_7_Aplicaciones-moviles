import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import {
  asegurarUsuarioDemo,
  CREDENCIAL_DEMO,
  CREDENCIAL_VENCIDA,
  iniciarSesion,
  simularSesionVencida,
  verificarSesion,
} from '../db/autenticacion';

export default function LoginScreen() {
  const db = useSQLiteContext();
  const router = useRouter();

  const [correo, setCorreo] = useState(CREDENCIAL_DEMO.correo);
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [avisoAcceso, setAvisoAcceso] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    asegurarUsuarioDemo(db).catch((error) => {
      if (activo) {
        const mensaje =
          error instanceof Error
            ? error.message
            : 'No se pudo preparar la cuenta de prueba.';
        setAvisoAcceso(mensaje);
      }
    });

    return () => {
      activo = false;
    };
  }, [db]);

  async function ingresar() {
    if (cargando) return;
    setAvisoAcceso(null);

    if (!correo.trim() || !password) {
      const mensaje = 'Ingresa tu correo y contraseña.';
      setAvisoAcceso(mensaje);
      Alert.alert('Campos incompletos', mensaje);
      return;
    }

    try {
      setCargando(true);

      await iniciarSesion(db, correo, password);
      setPassword('');
      setAvisoAcceso(null);
      router.replace('/');
    } catch (error: unknown) {
      const mensaje =
        error instanceof Error
          ? error.message
          : 'Ocurrió un problema. Inténtalo nuevamente.';

      setAvisoAcceso(mensaje);
      Alert.alert('No se pudo iniciar sesión', mensaje);
    } finally {
      setCargando(false);
    }
  }

  async function probarSesionVencida() {
    if (cargando) return;
    try {
      setCargando(true);
      setAvisoAcceso(null);

      await simularSesionVencida(db);
      const sesionValida = await verificarSesion(db);

      setCorreo(CREDENCIAL_VENCIDA.correo);
      setPassword('');

      if (!sesionValida) {
        const mensaje =
          'Tu sesión ha expirado. Inicia sesión nuevamente con vencido@ecoreporte.ec.';
        setAvisoAcceso(mensaje);
        Alert.alert('Sesión expirada', mensaje);
      }
    } catch (error: unknown) {
      const mensaje =
        error instanceof Error
          ? error.message
          : 'No se pudo simular la sesión vencida.';
      setAvisoAcceso(mensaje);
    } finally {
      setCargando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.encabezado}>
          <Text style={styles.icono}>🌱</Text>

          <Text style={styles.titulo}>
            EcoReporte Cuenca
          </Text>

          <Text style={styles.subtitulo}>
            Juntos podemos construir una ciudad más limpia.
          </Text>
        </View>

        <View style={styles.tarjeta}>
          <Text style={styles.tituloFormulario}>
            Iniciar sesión
          </Text>

          <Text style={styles.etiqueta}>
            Correo electrónico
          </Text>

          <TextInput
            style={styles.input}
            placeholder="ejemplo@correo.com"
            placeholderTextColor="#7A8B7E"
            value={correo}
            onChangeText={setCorreo}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!cargando}
          />

          <Text style={styles.etiqueta}>
            Contraseña
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Ingresa tu contraseña"
            placeholderTextColor="#7A8B7E"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!cargando}
            onSubmitEditing={ingresar}
          />

          <TouchableOpacity
            style={[
              styles.boton,
              cargando && styles.botonDesactivado,
            ]}
            activeOpacity={0.7}
            onPress={ingresar}
            disabled={cargando}
          >
            {cargando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.textoBoton}>
                Ingresar
              </Text>
            )}
          </TouchableOpacity>

          {avisoAcceso && (
            <Text style={styles.avisoError}>
              {avisoAcceso}
            </Text>
          )}

          <TouchableOpacity
            style={styles.botonSecundario}
            activeOpacity={0.7}
            onPress={probarSesionVencida}
            disabled={cargando}
          >
            <Text style={styles.textoBotonSecundario}>
              Probar sesión vencida
            </Text>
          </TouchableOpacity>

          <View style={styles.registroFila}>
            <Text style={styles.textoRegistro}>
              ¿No tienes una cuenta?
            </Text>

            <TouchableOpacity
              onPress={() => router.push('/registro')}
              disabled={cargando}
            >
              <Text style={styles.enlace}>
                Regístrate
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: '#F0F7F1',
  },
  contenido: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
  },
  encabezado: {
    alignItems: 'center',
    marginBottom: 30,
  },
  icono: {
    fontSize: 60,
    marginBottom: 10,
  },
  titulo: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#236B45',
  },
  subtitulo: {
    fontSize: 14,
    color: '#647568',
    textAlign: 'center',
    marginTop: 8,
  },
  tarjeta: {
    backgroundColor: '#FFFFFF',
    padding: 23,
    borderRadius: 18,
    elevation: 3,
  },
  tituloFormulario: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#244D35',
    marginBottom: 24,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    color: '#344B3A',
    marginBottom: 7,
  },
  input: {
    height: 49,
    borderWidth: 1,
    borderColor: '#D5E2D7',
    borderRadius: 10,
    paddingHorizontal: 13,
    marginBottom: 19,
    backgroundColor: '#FAFCFA',
    color: '#263B2D',
  },
  boton: {
    backgroundColor: '#287A4D',
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  botonDesactivado: {
    opacity: 0.6,
  },
  textoBoton: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  avisoError: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
  },
  botonSecundario: {
    marginTop: 12,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#287A4D',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F9F5',
  },
  textoBotonSecundario: {
    color: '#287A4D',
    fontSize: 14,
    fontWeight: '600',
  },
  registroFila: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 23,
    gap: 5,
  },
  textoRegistro: {
    color: '#647568',
    fontSize: 13,
  },
  enlace: {
    color: '#287A4D',
    fontWeight: 'bold',
    fontSize: 13,
  },
});