plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.afaq.life"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.hassansyrn.afaqlife"
        minSdk = 24
        targetSdk = 36
        versionCode = 25
        versionName = "3.0.0"
        manifestPlaceholders["label"] = "@string/app_name"
    }

    // -Pbeside: نسخة تجربة تُثبَّت بجانب نسخة المتجر ولا تلمس بياناتها
    if (project.hasProperty("beside")) {
        buildTypes.getByName("debug") {
            applicationIdSuffix = ".test"
            manifestPlaceholders["label"] = "آفاق 3 تجربة"
        }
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

dependencies {
    implementation("com.google.android.play:review:2.0.2")
    testImplementation("junit:junit:4.13.2")
    implementation("androidx.fragment:fragment-ktx:1.8.5")
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("com.google.android.gms:play-services-ads:23.6.0")
    implementation("com.android.billingclient:billing-ktx:8.0.0")
}
