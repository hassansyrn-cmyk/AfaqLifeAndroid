plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.afaq.life"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.hassansyrn.afaqlife"
        minSdk = 23
        targetSdk = 36
<<<<<<< HEAD
        versionCode = 7
        versionName = "1.2"
=======
        versionCode = 13
        versionName = "1.8"
>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        buildConfig = true
    }
}

<<<<<<< HEAD
kotlin {
    jvmToolchain(17)
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
=======
dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-ktx:1.9.3")
>>>>>>> 81c2ce4 (Update Afaq Life Android v1.8 modified)
    implementation("com.google.android.gms:play-services-ads:23.6.0")
}
