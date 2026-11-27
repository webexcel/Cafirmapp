# R8 rules for release builds (code shrinking/obfuscation is on — Google
# Play requires DEX optimisation). React Native core and most libraries ship
# their own consumer rules; the keeps below cover native modules that are
# reached through reflection or JNI, where renaming would break at runtime.

# React Native / Hermes core (belt and braces on top of the bundled rules)
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }
-keep class com.facebook.react.bridge.** { *; }

# Native-module libraries used by the app
-keep class com.swmansion.** { *; }                          # reanimated, gesture-handler, screens, worklets
-keep class com.th3rdwave.safeareacontext.** { *; }
-keep class com.horcrux.svg.** { *; }
-keep class com.oblador.keychain.** { *; }
-keep class com.oblador.vectoricons.** { *; }
-keep class com.reactnativecommunity.asyncstorage.** { *; }
-keep class com.agontuk.RNFusedLocation.** { *; }            # geolocation-service
-keep class com.learnium.RNDeviceInfo.** { *; }
-keep class com.henninghall.date_picker.** { *; }

# The app's own classes (MainApplication, MainActivity) are tiny; keep them.
-keep class com.cafirmmobile.** { *; }

# react-native-device-info reaches the Play Install Referrer library by reflection
-keep class com.android.installreferrer.** { *; }
