.PHONY: up down logs build restore superuser

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f

build:
	docker compose build

restore:
	docker compose run --rm zuwa litestream restore -config /etc/litestream.yml /pb/pb_data/data.db

superuser:
	docker compose exec zuwa /pb/pocketbase superuser create admin@zuwa.local 'ChangeMe123!'
