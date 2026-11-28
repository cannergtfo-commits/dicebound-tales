import { GAME_NAME } from './Title';
import { useBack } from './common';
export function About({ onBack }: { onBack: () => void }) {
  useBack(onBack);
  return (
    <div className="page about" data-testid="about">
      <header className="topbar"><button className="icon-btn" onClick={onBack}>‹</button><h2>About & Credits</h2><span /></header>
      <div className="scroll pad">
        <h3>{GAME_NAME}</h3>
        <p>A text-driven fantasy role-playing game with an automated narrator. Choices, dice and companions shape three tales set in the land of Thalorin. Everything runs offline on your device.</p>
        <h4>Game rules: SRD 5.1</h4>
        <p className="legal">This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.</p>
        <p className="small">Mechanics, monster stat blocks and spells used here are drawn from the SRD 5.1 and adapted (for example, encounters are scaled for a small party). {GAME_NAME} is an independent fan-made game. It is not affiliated with, endorsed, sponsored, or specifically approved by Wizards of the Coast LLC.</p>
        <h4>Setting & characters</h4>
        <p>The world of Thalorin (Emberhollow, the Gloamwood, Mount Drakenspire, Grimfang Hold, the Black Crags, the Stonehorn herds, the Gilded Griffin and their people) and the narrator Lyra, with Pip, Wren, Bramble and Hearth, are the owner's original creations, used with permission. All adventures, companions and dialogue are original to this game.</p>
        <h4>Art</h4>
        <p>Character portraits, companions, monsters, scenes and Lyra's expressions were generated for this game with an AI image tool and compressed to WebP.</p>
        <h4>Tech</h4>
        <p className="small">Built with React, TypeScript and Vite inside a native Android WebView. Saves are stored on this device only.</p>
        <p className="small">Version 1.1.0</p>
      </div>
    </div>
  );
}
