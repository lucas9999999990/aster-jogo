#!/bin/bash
# Monta o ASTER para Android, sem assinar: saida/ASTER-loja.aab (Play Store), saida/ASTER-link.apk (download) e saida/teste.apk (emulador).
set -euo pipefail
cd "$(dirname "$0")"
NOME=3.5; CODIGO=35; ALVO=36; MINIMO=24
SDK=${ANDROID_HOME:?}; BT=$(ls -d "$SDK"/build-tools/3[6-9]* | sort -V | tail -1); JAR=$SDK/platforms/android-$ALVO/android.jar
rm -rf obra saida; mkdir -p obra/assets/jogo saida
cp ../*.{html,js,json,png,jpg,mp3,woff2} obra/assets/jogo/
rm -f obra/assets/jogo/{sw.js,versao.json,manifest.json,privacidade.html,excluir-conta.html}
montar() { # nome, da_loja, debug, formato
  local D=obra/$1; rm -rf "$D"; mkdir -p "$D"/res/{values,mipmap-anydpi-v26} "$D"/{ger,cls,dex}
  cp estilo.xml "$D/res/values/"
  echo "<resources><bool name=\"da_loja\">$2</bool></resources>" > "$D/res/values/opcoes.xml"
  for t in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do mkdir -p "$D/res/mipmap-${t%:*}"; convert icone.png -resize "${t#*:}x${t#*:}" "$D/res/mipmap-${t%:*}/icone.png"; done
  mkdir -p "$D/res/drawable-xxxhdpi"; cp icone_frente.png icone_fundo.png "$D/res/drawable-xxxhdpi/"
  echo '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@drawable/icone_fundo"/><foreground android:drawable="@drawable/icone_frente"/></adaptive-icon>' > "$D/res/mipmap-anydpi-v26/icone.xml"
  "$BT/aapt2" compile --dir "$D/res" -o "$D/res.zip"
  "$BT/aapt2" link $4 $3 -I "$JAR" --manifest AndroidManifest.xml --min-sdk-version $MINIMO --target-sdk-version $ALVO --version-code $CODIGO --version-name $NOME \
    -A obra/assets --java "$D/ger" -0 mp3 -0 woff2 -o "$D/base.apk" "$D/res.zip" --auto-add-overlay
  javac -nowarn --release 11 -cp "$JAR" -d "$D/cls" Principal.java $(find "$D/ger" -name '*.java')
  "$BT/d8" --release --min-api $MINIMO --lib "$JAR" --output "$D/dex" $(find "$D/cls" -name '*.class')
}
# APK para baixar por link e APK de teste
montar link false "" ""; (cd obra/link/dex && zip -q ../base.apk classes.dex); "$BT/zipalign" -f -p 4 obra/link/base.apk saida/ASTER-link.apk
montar teste true "--debug-mode" ""; (cd obra/teste/dex && zip -q ../base.apk classes.dex); "$BT/zipalign" -f -p 4 obra/teste/base.apk obra/teste.apk
[ -f obra/debug.ks ] || keytool -genkeypair -keystore obra/debug.ks -storepass android -keypass android -alias d -keyalg RSA -validity 30 -dname CN=teste 2>/dev/null
"$BT/apksigner" sign --ks obra/debug.ks --ks-pass pass:android --out saida/teste.apk obra/teste.apk; rm -f saida/*.idsig
# pacote da Play Store
montar loja true "" "--proto-format"
M=obra/modulo; rm -rf $M; mkdir -p $M/{manifest,dex}; (cd $M && unzip -q ../loja/base.apk && mv AndroidManifest.xml manifest/ && cp ../loja/dex/classes.dex dex/ && zip -qr ../base.zip manifest dex res assets resources.pb)
java -jar "$BUNDLETOOL" build-bundle --modules=obra/base.zip --output=saida/ASTER-loja.aab
java -jar "$BUNDLETOOL" validate --bundle=saida/ASTER-loja.aab | head -5
"$BT/aapt2" dump badging saida/ASTER-link.apk | grep -E "^package|dkVersion|application-label:|uses-permission"
ls -la saida
