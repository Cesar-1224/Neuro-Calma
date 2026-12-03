package com.neurocalma.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

// Copia este archivo a: android/app/src/main/java/com/neurocalma/app/MainActivity.java
// (reemplaza el que crea "npx cap add android"). Activa el modo borde a borde
// que pide Android 15+ para que la barra de estado no tape el encabezado.
public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);
    }
}
