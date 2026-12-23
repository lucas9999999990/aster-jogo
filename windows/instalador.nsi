Unicode true
SetCompressor /SOLID lzma
SetCompressorDictSize 64
!include "MUI2.nsh"
!define CHAVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\ASTER"
Name "ASTER"
OutFile "ASTER-Instalador-3.3.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\ASTER"
VIProductVersion "3.3.0.0"
VIAddVersionKey /LANG=1046 "ProductName" "ASTER"
VIAddVersionKey /LANG=1046 "FileDescription" "Instalador do ASTER"
VIAddVersionKey /LANG=1046 "FileVersion" "3.3.0.0"
VIAddVersionKey /LANG=1046 "CompanyName" "lfs websystem"
VIAddVersionKey /LANG=1046 "LegalCopyright" "Lucas Ferreira Santos"
!define MUI_ICON "aster.ico"
!define MUI_UNICON "aster.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\ASTER.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Jogar ASTER agora"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
Section "Jogo"
  ; pasta fixa e só do jogo: a versão antiga sai antes de entrar a nova
  IfFileExists "$INSTDIR\ASTER.exe" 0 +5
  ClearErrors
  Delete "$INSTDIR\ASTER.exe"
  IfErrors 0 +2
  Abort "Feche o ASTER e abra o instalador de novo."
  SetOutPath "$INSTDIR"
  File /r "saida\win-unpacked\*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$DESKTOP\ASTER.lnk" "$INSTDIR\ASTER.exe"
  CreateShortcut "$SMPROGRAMS\ASTER.lnk" "$INSTDIR\ASTER.exe"
  WriteRegStr HKCU "${CHAVE}" "DisplayName" "ASTER"
  WriteRegStr HKCU "${CHAVE}" "DisplayVersion" "3.3"
  WriteRegStr HKCU "${CHAVE}" "Publisher" "lfs websystem"
  WriteRegStr HKCU "${CHAVE}" "DisplayIcon" "$INSTDIR\ASTER.exe"
  WriteRegStr HKCU "${CHAVE}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${CHAVE}" "NoModify" 1
  WriteRegDWORD HKCU "${CHAVE}" "NoRepair" 1
SectionEnd
Section "Uninstall" ; o progresso salvo não é apagado
  Delete "$DESKTOP\ASTER.lnk"
  Delete "$SMPROGRAMS\ASTER.lnk"
  RMDir /r "$INSTDIR\locales"
  RMDir /r "$INSTDIR\resources"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${CHAVE}"
SectionEnd
