# Capacitor Core & Plugin reflection rules (required when R8 minifyEnabled=true)
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
    @com.getcapacitor.PluginMethod <methods>;
}
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep @com.getcapacitor.NativePlugin class * { *; }
-keep class com.getcapacitor.** { *; }
-keep class com.hisabnikash.v2.** { *; }
-keep class org.apache.cordova.** { *; }

# Keep AndroidX SplashScreen & FileProvider intact
-keep class androidx.core.splashscreen.** { *; }
-keep class androidx.core.content.FileProvider { *; }

# Suppress harmless optional annotation warnings during R8
-dontwarn kotlin.**
-dontwarn kotlinx.**
-dontwarn org.apache.cordova.**
