import asyncio
import logging
import os

from aiogram import Bot, Dispatcher, F
from aiogram.enums import ChatType
from aiogram.filters import CommandStart
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, Message, WebAppInfo

MINI_APP_URL = "https://arnautovaksyu09-jpg.github.io/12.12/"

dispatcher = Dispatcher()


@dispatcher.message(CommandStart(), F.chat.type == ChatType.PRIVATE)
async def start(message: Message) -> None:
    keyboard = InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="Открыть открытку 💌",
                    web_app=WebAppInfo(url=MINI_APP_URL),
                )
            ]
        ]
    )
    await message.answer("Для тебя есть сюрприз 🎁", reply_markup=keyboard)


async def main() -> None:
    token = os.environ.get("BOT_TOKEN", "").strip()
    if not token:
        raise SystemExit("Задайте BOT_TOKEN в переменных окружения.")

    logging.basicConfig(level=logging.INFO)
    bot = Bot(token=token)
    await dispatcher.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
