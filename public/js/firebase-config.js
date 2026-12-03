// Configuración del proyecto Firebase "neuro-calma" (app Web).
// Estos valores son públicos por diseño: la seguridad está en firestore.rules.
// Nota: measurementId es de Google Analytics; la app NO carga Analytics.
// Si algún día lo activas, actualiza el aviso de privacidad y los formularios de las tiendas.

export const firebaseConfig = {
  apiKey: "AIzaSyA9j_Pmftogn7VxAtwenUFL3ee-aKNZ9aU",
  authDomain: "neuro-calma.firebaseapp.com",
  projectId: "neuro-calma",
  storageBucket: "neuro-calma.firebasestorage.app",
  messagingSenderId: "451467261406",
  appId: "1:451467261406:web:48ec902296e310924b594f",
  measurementId: "G-T5MB139BNZ",
};

// ID de la base de datos de Firestore. La creada en la consola se llama "default" (sin paréntesis).
// Si algún día usas la base predeterminada "(default)", cambia este valor y "database" en firebase.json.
export const firestoreDatabaseId = "default";

// API de NeuroCalma (Cloudflare Workers, carpeta api/). Déjala vacía para usar solo el motor local.
// La llave de OpenAI NO va aquí (este archivo es público): es un secreto del Worker (npx wrangler secret put OPENAI_API_KEY).
// Después de «npx wrangler deploy», pega aquí la dirección que te da, por ejemplo:
//   https://neurocalma-api.TU-SUBDOMINIO.workers.dev
export const apiConfig = {
  url: "https://neurocalma-api.neurocalma-tec.workers.dev",
  tiempoMaximoMs: 8000,     // si la IA tarda más, se usa la respuesta del motor local
  tiempoMejoradaMs: 25000,  // «respuesta mejorada» (OpenAI): espera máxima antes de quedarse con la local
};
