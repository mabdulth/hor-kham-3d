import asyncio
import os
import edge_tts

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "voices")
os.makedirs(OUT_DIR, exist_ok=True)

LINES = [
    ("battle_start", "th-TH-NiwatNeural", "-6Hz", "-6%",
     "ไพร่พลทั้งปวงจงฟัง! บัดนี้ถึงเพลาแห่งมหาศึกหอคำแล้ว จงบุกทะลวงประตูเมืองให้สิ้นซาก!"),
    ("lightning", "th-TH-NiwatNeural", "-8Hz", "-4%",
     "ด้วยเดชะแห่งอัสนีบาต! จงพินาศสิ้นไปต่อหน้าข้า!"),
    ("surya_chakra", "th-TH-NiwatNeural", "-10Hz", "-8%",
     "สุริยจักรแห่งองค์สุริยเทพ จงเผาผลาญปฐพีให้เป็นจุณ!"),
    ("king_challenge", "th-TH-NiwatNeural", "-12Hz", "-8%",
     "บังอาจนัก! กล้าบุกเข้ามาถึงท้องพระโรงหอคำเชียวรึ ทหาร! จงบั่นหัวมันเสีย!"),
    ("throne_seize", "th-TH-NiwatNeural", "-8Hz", "-8%",
     "บัดนี้บัลลังก์หอคำเป็นของข้าแต่เพียงผู้เดียว! ทหาร จงนำตัวอดีตเจ้าหลวงไปสำเร็จโทษบัดเดี๋ยวนี้!"),
    ("queen_coronation", "th-TH-PremwadeeNeural", "-2Hz", "-8%",
     "ขอเดชะฝ่าละอองธุลีพระบาท หม่อมฉันจันทรเทวี ขอน้อมรับพระบรมราชโองการเพคะ"),
    ("invasion", "th-TH-NiwatNeural", "-2Hz", "+2%",
     "ทูลฝ่าพระบาท! กองทัพข้าศึกยกพลช้างม้าข้ามแม่น้ำมาประชิดพระนครแล้วพระเจ้าข้า!"),
    ("mahabharata", "th-TH-NiwatNeural", "-18Hz", "-12%",
     "เหล่ามนุษย์ผู้โอหัง! พวกเจ้ากล้าท้าทายศรพรหมมาสแห่งมหาภารตะเชียวรึ!"),
    ("shrine_blessing", "th-TH-PremwadeeNeural", "-4Hz", "-10%",
     "ขออำนาจเทพยดาฟ้าดิน จงคุ้มครองพระนครและชุบชีวิตเหล่าทหารกล้าให้คืนชีพเทอญ"),
    ("summon_deities", "th-TH-NiwatNeural", "-10Hz", "-8%",
     "ข้าแต่มหาเทพทั้งห้า! โปรดเสด็จลงมาปราบมารร้ายให้สิ้นแผ่นดิน!"),
    ("heavens_victory", "th-TH-PremwadeeNeural", "-4Hz", "-10%",
     "มหาศึกสิ้นสุดลงแล้ว เหล่าทวยเทพเสด็จคืนสู่สวรรคาลัย ชัยชนะเป็นของหอคำ!"),
    ("sail_caribbean", "th-TH-NiwatNeural", "-6Hz", "-4%",
     "กางใบเรือขึ้นให้เต็มกำลัง! มุ่งหน้าสู่มหาสมุทรแคริบเบียน ปราบโจรสลัดให้สิ้นซาก!"),
]

def gen_gtts_female(out_path, text):
    from gtts import gTTS
    gTTS(text=text, lang="th", slow=False).save(out_path)
    return os.path.getsize(out_path)

async def gen_one(key, voice, pitch, rate, text):
    out_path = os.path.join(OUT_DIR, f"{key}.mp3")
    if os.path.exists(out_path) and os.path.getsize(out_path) > 5000:
        print(f"SKIP {key}.mp3 ({os.path.getsize(out_path)} bytes)")
        return
    # Try edge-tts first (2 attempts), fallback to Google Thai female voice for Premwadee
    for attempt in range(1, 3):
        try:
            comm = edge_tts.Communicate(text=text, voice=voice, pitch=pitch, rate=rate)
            await comm.save(out_path)
            sz = os.path.getsize(out_path)
            if sz > 5000:
                print(f"OK edge-tts {key}.mp3 ({sz} bytes)")
                return
        except Exception as e:
            print(f"edge-tts {key} attempt {attempt} err: {type(e).__name__}")
            await asyncio.sleep(1.0)
    if voice == "th-TH-PremwadeeNeural":
        sz = gen_gtts_female(out_path, text)
        print(f"OK gTTS-female {key}.mp3 ({sz} bytes)")
        return
    raise RuntimeError(f"Failed to generate {key}")

async def main():
    for args in LINES:
        await gen_one(*args)
        await asyncio.sleep(0.4)

if __name__ == "__main__":
    asyncio.run(main())
