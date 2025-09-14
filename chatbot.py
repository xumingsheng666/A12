# chat.py
import sys
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

MODEL_ID = "Qwen/Qwen1.5-0.5B-Chat"
DEVICE   = "auto"
MAX_NEW_TOKENS = 512

tokenizer = AutoTokenizer.from_pretrained(
    MODEL_ID,
    torch_dtype="auto",
    device_map=DEVICE,
    trust_remote_code=False
)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    torch_dtype="auto",
    device_map=DEVICE
)

def get_response(user_input: str) -> str:
    """单轮对话：显式传入 attention_mask，避免 pad/eos 混淆的警告"""
    messages = [
        {"role": "system", "content": "You are a helpful assistant."},
        {"role": "user",   "content": user_input},
    ]
    text = tokenizer.apply_chat_template(
        messages,
        tokenize=False,
        add_generation_prompt=True
    )

    model_inputs = tokenizer(
        text,
        return_tensors="pt",
        padding=True,
    ).to(model.device)

    gen_ids = model.generate(
        **model_inputs,
        max_new_tokens=512,
        do_sample=True,
        temperature=0.7,
        top_p=0.9,
        pad_token_id=tokenizer.eos_token_id
    )

    gen_ids = [out[len(inp):] for inp, out in zip(model_inputs.input_ids, gen_ids)]
    return tokenizer.batch_decode(gen_ids, skip_special_tokens=True)[0].strip()

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("用法: python chat.py \"你的问题\"") 
        sys.exit(0)
    user_input = " ".join(sys.argv[1:])
    print("Chatbot:", get_response(user_input))