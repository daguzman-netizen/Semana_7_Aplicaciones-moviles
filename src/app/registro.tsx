import { useState } from 'react';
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
  registrarUsuario,
  validarRegistro,
} from '../db/autenticacion';

export default function RegistroScreen() {
  const db = useSQLiteContext();
  const router = useRouter();

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [cargando, setCargando] = useState(false);

  const registrar = async () => {
    if (cargando) return;

    // Comprobar que las contraseñas coincidan
    if (password !== confirmarPassword) {
      Alert.alert(
        'Error',
        'Las contraseñas no coinciden.'
      );
      return;
    }

    const datos = {
      nombre,
      correo,
      password,
    };

    // Validar los campos
    const error = validarRegistro(datos);

    if (error) {
      Alert.alert('Datos incorrectos', error);
      return;
    }

    try {
      setCargando(true);

      // Registrar usuario en SQLite
      await registrarUsuario(db, datos);

      Alert.alert(
        'Registro exitoso',
        'Tu cuenta ha sido creada correctamente.',
        [
          {
            text: 'Aceptar',
            onPress: () => {
              setNombre('');
              setCorreo('');
              setPassword('');
              setConfirmarPassword('');
              router.replace('/login');
            },
          },
        ]
      );
    } catch (error: unknown) {
      console.error('Error de registro:', error);

      Alert.alert(
        'No se pudo registrar',
        error instanceof Error
          ? error.message
          : 'Ocurrió un problema al crear tu cuenta.'
      );
    } finally {
      setCargando(false);
    }
  };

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
          <Text style={styles.titulo}>EcoReporte Cuenca</Text>
          <Text style={styles.subtitulo}>
            Crea tu cuenta y ayuda a cuidar nuestra ciudad.
          </Text>
        </View>

        <View style={styles.formulario}>
          <Text style={styles.tituloFormulario}>
            Crear una cuenta
          </Text>

          <Text style={styles.etiqueta}>Nombre completo</Text>
          <TextInput
            style={styles.input}
            placeholder="Ingresa tu nombre"
            placeholderTextColor="#7A8B7E"
            value={nombre}
            onChangeText={setNombre}
            autoCapitalize="words"
            editable={!cargando}
          />

          <Text style={styles.etiqueta}>Correo electrónico</Text>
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

          <Text style={styles.etiqueta}>Contraseña</Text>
          <TextInput
            style={styles.input}
            placeholder="Mínimo 8 caracteres"
            placeholderTextColor="#7A8B7E"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!cargando}
          />

          <Text style={styles.etiqueta}>
            Confirmar contraseña
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Repite tu contraseña"
            placeholderTextColor="#7A8B7E"
            value={confirmarPassword}
            onChangeText={setConfirmarPassword}
            secureTextEntry
            editable={!cargando}
          />

          <TouchableOpacity
            style={[
              styles.boton,
              cargando && styles.botonDesactivado,
            ]}
            onPress={registrar}
            disabled={cargando}
          >
            {cargando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.textoBoton}>
                Crear cuenta
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.loginFila}>
            <Text style={styles.textoLogin}>
              ¿Ya tienes una cuenta?
            </Text>

            <TouchableOpacity
              onPress={() => router.replace('/login')}
              disabled={cargando}
            >
              <Text style={styles.enlace}>
                Inicia sesión
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.nota}>
            Tus datos de acceso serán protegidos mediante
            mecanismos de seguridad.
          </Text>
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
    marginBottom: 25,
  },
  icono: {
    fontSize: 55,
    marginBottom: 8,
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
  formulario: {
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 18,
    elevation: 3,
  },
  tituloFormulario: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#244D35',
    marginBottom: 22,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    color: '#344B3A',
    marginBottom: 7,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#D5E2D7',
    borderRadius: 10,
    paddingHorizontal: 13,
    marginBottom: 17,
    backgroundColor: '#FAFCFA',
    color: '#263B2D',
  },
  boton: {
    backgroundColor: '#287A4D',
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  botonDesactivado: {
    opacity: 0.6,
  },
  textoBoton: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loginFila: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 18,
    gap: 5,
  },
  textoLogin: {
    color: '#647568',
    fontSize: 13,
  },
  enlace: {
    color: '#287A4D',
    fontWeight: 'bold',
    fontSize: 13,
  },
  nota: {
    fontSize: 12,
    color: '#78877B',
    textAlign: 'center',
    marginTop: 14,
  },
});