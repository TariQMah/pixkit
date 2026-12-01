# Record a README GIF with VHS (https://github.com/charmbracelet/vhs):
#   vhs demo.tape
# Output: docs/demo.gif
Output docs/demo.gif
Set Shell bash
Set FontSize 16
Set Width 1280
Set Height 720
Set TypingSpeed 45ms
Set Theme "Catppuccin Mocha"

Hide
Type "export PS1='pixkit $ '"
Enter
# Assume the package is built locally; fall back to node dist/cli.js
Type "alias pixkit='node dist/cli.js'"
Enter
Ctrl+L
Show

Type "pixkit generate --key 123e4567-e12b-12d1-a456-426655440000 --name 'Fulano de Tal' --city BRASILIA"
Enter
Sleep 1.5s

Type "pixkit validate '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D'"
Enter
Sleep 1.2s

Type "pixkit parse '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D' --json"
Enter
Sleep 2s

Type "pixkit qr '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D' --out /tmp/pixkit-demo.svg"
Enter
Sleep 1.5s

Type "echo done"
Enter
Sleep 1s
