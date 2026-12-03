-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "roles" (
    "id_role" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id_role")
);

-- CreateTable
CREATE TABLE "clients" (
    "id_client" SERIAL NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "email" VARCHAR(100),
    "password_hash" VARCHAR(255) NOT NULL,
    "theme" VARCHAR(10) NOT NULL DEFAULT 'light',
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id_client")
);

-- CreateTable
CREATE TABLE "service_categories" (
    "id_category" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,

    CONSTRAINT "service_categories_pkey" PRIMARY KEY ("id_category")
);

-- CreateTable
CREATE TABLE "parts" (
    "id_part" SERIAL NOT NULL,
    "article" VARCHAR(50) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "unit" VARCHAR(20) NOT NULL,
    "stock_qty" INTEGER NOT NULL DEFAULT 0,
    "reserved_qty" INTEGER NOT NULL DEFAULT 0,
    "min_stock" INTEGER NOT NULL DEFAULT 0,
    "price" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "parts_pkey" PRIMARY KEY ("id_part")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "id_supplier" SERIAL NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "contact_name" VARCHAR(150),
    "phone" VARCHAR(16),

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id_supplier")
);

-- CreateTable
CREATE TABLE "service_bays" (
    "id_bay" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'свободен',

    CONSTRAINT "service_bays_pkey" PRIMARY KEY ("id_bay")
);

-- CreateTable
CREATE TABLE "users" (
    "id_user" SERIAL NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "login" VARCHAR(50) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role_id" INTEGER NOT NULL,
    "theme" VARCHAR(10) NOT NULL DEFAULT 'light',
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id_user")
);

-- CreateTable
CREATE TABLE "cars" (
    "id_car" SERIAL NOT NULL,
    "client_id" INTEGER NOT NULL,
    "vin" VARCHAR(17) NOT NULL,
    "plate_number" VARCHAR(15) NOT NULL,
    "make_model" VARCHAR(100) NOT NULL,
    "mileage" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "cars_pkey" PRIMARY KEY ("id_car")
);

-- CreateTable
CREATE TABLE "services" (
    "id_service" SERIAL NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "norm_hours" DECIMAL(4,2) NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "category_id" INTEGER NOT NULL,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id_service")
);

-- CreateTable
CREATE TABLE "mechanics" (
    "id_mechanic" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "specialization" VARCHAR(100),
    "rate_per_hour" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "mechanics_pkey" PRIMARY KEY ("id_mechanic")
);

-- CreateTable
CREATE TABLE "work_orders" (
    "id_work_order" SERIAL NOT NULL,
    "car_id" INTEGER NOT NULL,
    "mechanic_id" INTEGER,
    "bay_id" INTEGER,
    "status" VARCHAR(20) NOT NULL DEFAULT 'записан',
    "approval_status" VARCHAR(20) NOT NULL DEFAULT 'не отправлена',
    "discount_percent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "total_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "scheduled_at" TIMESTAMP(6) NOT NULL,
    "complaint" TEXT,
    "damage_notes" TEXT,
    "act_file" VARCHAR(255),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMP(6),

    CONSTRAINT "work_orders_pkey" PRIMARY KEY ("id_work_order")
);

-- CreateTable
CREATE TABLE "work_order_items" (
    "id_item" SERIAL NOT NULL,
    "work_order_id" INTEGER NOT NULL,
    "service_id" INTEGER,
    "part_id" INTEGER,
    "quantity" INTEGER NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "is_reserved" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "work_order_items_pkey" PRIMARY KEY ("id_item")
);

-- CreateTable
CREATE TABLE "payments" (
    "id_payment" SERIAL NOT NULL,
    "work_order_id" INTEGER NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "method" VARCHAR(20) NOT NULL,
    "paid_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receipt_file" VARCHAR(255) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id_payment")
);

-- CreateTable
CREATE TABLE "purchase_orders" (
    "id_purchase" SERIAL NOT NULL,
    "supplier_id" INTEGER NOT NULL,
    "part_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "received_qty" INTEGER NOT NULL DEFAULT 0,
    "status" VARCHAR(20) NOT NULL DEFAULT 'заказан',
    "ordered_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "received_at" TIMESTAMP(6),

    CONSTRAINT "purchase_orders_pkey" PRIMARY KEY ("id_purchase")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id_log" BIGSERIAL NOT NULL,
    "user_id" INTEGER,
    "client_id" INTEGER,
    "action" VARCHAR(20) NOT NULL,
    "entity" VARCHAR(50) NOT NULL,
    "entity_id" INTEGER,
    "old_value" JSONB,
    "new_value" JSONB,
    "ip" INET,
    "user_agent" VARCHAR(255),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id_log")
);

-- CreateTable
CREATE TABLE "work_order_approvals" (
    "id_approval" SERIAL NOT NULL,
    "work_order_id" INTEGER NOT NULL,
    "version" INTEGER NOT NULL,
    "total_amount" DECIMAL(10,2) NOT NULL,
    "items_snapshot" JSONB NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'отправлена',
    "sent_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decided_at" TIMESTAMP(6),
    "comment" VARCHAR(200),

    CONSTRAINT "work_order_approvals_pkey" PRIMARY KEY ("id_approval")
);

-- CreateTable
CREATE TABLE "backup_log" (
    "id_backup" SERIAL NOT NULL,
    "kind" VARCHAR(20) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'running',
    "file_name" VARCHAR(255),
    "size_mb" DECIMAL(10,2),
    "started_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(6),
    "initiated_by" INTEGER,
    "comment" VARCHAR(255),

    CONSTRAINT "backup_log_pkey" PRIMARY KEY ("id_backup")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "clients_phone_key" ON "clients"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "clients_email_key" ON "clients"("email");

-- CreateIndex
CREATE UNIQUE INDEX "service_categories_name_key" ON "service_categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "parts_article_key" ON "parts"("article");

-- CreateIndex
CREATE UNIQUE INDEX "service_bays_name_key" ON "service_bays"("name");

-- CreateIndex
CREATE UNIQUE INDEX "users_login_key" ON "users"("login");

-- CreateIndex
CREATE UNIQUE INDEX "cars_vin_key" ON "cars"("vin");

-- CreateIndex
CREATE INDEX "cars_plate_number_idx" ON "cars"("plate_number");

-- CreateIndex
CREATE UNIQUE INDEX "mechanics_user_id_key" ON "mechanics"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_work_order_id_key" ON "payments"("work_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "work_order_approvals_work_order_id_version_key" ON "work_order_approvals"("work_order_id", "version");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id_role") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cars" ADD CONSTRAINT "cars_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id_client") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "service_categories"("id_category") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mechanics" ADD CONSTRAINT "mechanics_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_car_id_fkey" FOREIGN KEY ("car_id") REFERENCES "cars"("id_car") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_mechanic_id_fkey" FOREIGN KEY ("mechanic_id") REFERENCES "mechanics"("id_mechanic") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_bay_id_fkey" FOREIGN KEY ("bay_id") REFERENCES "service_bays"("id_bay") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_items" ADD CONSTRAINT "work_order_items_work_order_id_fkey" FOREIGN KEY ("work_order_id") REFERENCES "work_orders"("id_work_order") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_items" ADD CONSTRAINT "work_order_items_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id_service") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_items" ADD CONSTRAINT "work_order_items_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "parts"("id_part") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_work_order_id_fkey" FOREIGN KEY ("work_order_id") REFERENCES "work_orders"("id_work_order") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id_supplier") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_part_id_fkey" FOREIGN KEY ("part_id") REFERENCES "parts"("id_part") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id_client") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_order_approvals" ADD CONSTRAINT "work_order_approvals_work_order_id_fkey" FOREIGN KEY ("work_order_id") REFERENCES "work_orders"("id_work_order") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backup_log" ADD CONSTRAINT "backup_log_initiated_by_fkey" FOREIGN KEY ("initiated_by") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ============================================================
-- CHECK-ограничения
-- ============================================================

ALTER TABLE clients
    ADD CONSTRAINT clients_theme_check CHECK (theme IN ('light', 'dark'));

ALTER TABLE parts
    ADD CONSTRAINT parts_stock_qty_check    CHECK (stock_qty >= 0),
    ADD CONSTRAINT parts_reserved_qty_check CHECK (reserved_qty >= 0),
    ADD CONSTRAINT parts_min_stock_check    CHECK (min_stock >= 0),
    ADD CONSTRAINT parts_price_check        CHECK (price >= 0),
    ADD CONSTRAINT parts_reserved_le_stock  CHECK (reserved_qty <= stock_qty);

ALTER TABLE service_bays
    ADD CONSTRAINT service_bays_status_check CHECK (status IN ('свободен', 'занят'));

ALTER TABLE users
    ADD CONSTRAINT users_theme_check CHECK (theme IN ('light', 'dark'));

ALTER TABLE cars
    ADD CONSTRAINT cars_vin_check     CHECK (char_length(vin) = 17),
    ADD CONSTRAINT cars_mileage_check CHECK (mileage >= 0);

ALTER TABLE services
    ADD CONSTRAINT services_norm_hours_check CHECK (norm_hours > 0),
    ADD CONSTRAINT services_price_check      CHECK (price >= 0);

ALTER TABLE mechanics
    ADD CONSTRAINT mechanics_rate_per_hour_check CHECK (rate_per_hour >= 0);

ALTER TABLE work_orders
    ADD CONSTRAINT work_orders_status_check CHECK (status IN ('записан', 'принят', 'диагностика', 'согласование',
                                                              'в работе', 'готов', 'закрыт', 'отменён')),
    ADD CONSTRAINT work_orders_approval_status_check
        CHECK (approval_status IN ('не отправлена', 'ожидает', 'принята', 'отклонена')),
    ADD CONSTRAINT work_orders_discount_check     CHECK (discount_percent BETWEEN 0 AND 100),
    ADD CONSTRAINT work_orders_total_amount_check CHECK (total_amount >= 0),
    ADD CONSTRAINT work_orders_assigned_check
        CHECK (status IN ('записан', 'отменён') OR (mechanic_id IS NOT NULL AND bay_id IS NOT NULL)),
    ADD CONSTRAINT work_orders_closed_check
        CHECK (status <> 'закрыт' OR (act_file IS NOT NULL AND closed_at IS NOT NULL));

ALTER TABLE work_order_items
    ADD CONSTRAINT work_order_items_quantity_check CHECK (quantity > 0),
    ADD CONSTRAINT work_order_items_price_check    CHECK (price >= 0),
    ADD CONSTRAINT work_order_items_kind_check     CHECK ((service_id IS NOT NULL) <> (part_id IS NOT NULL)),
    ADD CONSTRAINT work_order_items_reserved_check CHECK (part_id IS NOT NULL OR is_reserved = false);

ALTER TABLE payments
    ADD CONSTRAINT payments_amount_check CHECK (amount >= 0),
    ADD CONSTRAINT payments_method_check CHECK (method IN ('наличные', 'карта'));

ALTER TABLE purchase_orders
    ADD CONSTRAINT purchase_orders_quantity_check     CHECK (quantity > 0),
    ADD CONSTRAINT purchase_orders_received_qty_check CHECK (received_qty >= 0),
    ADD CONSTRAINT purchase_orders_status_check       CHECK (status IN ('заказан', 'получен', 'отменён')),
    ADD CONSTRAINT purchase_orders_received_at_check  CHECK (received_at IS NULL OR status = 'получен');

ALTER TABLE audit_log
    ADD CONSTRAINT audit_log_actor_check CHECK ((user_id IS NOT NULL) <> (client_id IS NOT NULL));

ALTER TABLE work_order_approvals
    ADD CONSTRAINT work_order_approvals_version_check      CHECK (version >= 1),
    ADD CONSTRAINT work_order_approvals_total_amount_check CHECK (total_amount >= 0),
    ADD CONSTRAINT work_order_approvals_status_check       CHECK (status IN ('отправлена', 'принята', 'отклонена')),
    ADD CONSTRAINT work_order_approvals_decided_at_check
        CHECK ((status = 'отправлена' AND decided_at IS NULL)
            OR (status <> 'отправлена' AND decided_at IS NOT NULL));

ALTER TABLE backup_log
    ADD CONSTRAINT backup_log_kind_check
        CHECK (kind IN ('full', 'incremental', 'restore', 'restore_test', 'archive')),
    ADD CONSTRAINT backup_log_status_check      CHECK (status IN ('running', 'success', 'error')),
    ADD CONSTRAINT backup_log_size_mb_check     CHECK (size_mb >= 0),
    ADD CONSTRAINT backup_log_finished_at_check CHECK (finished_at IS NULL OR finished_at >= started_at);


-- ============================================================
-- Один пост — не более одного открытого наряда
-- ============================================================

CREATE UNIQUE INDEX work_orders_bay_open_uq
ON work_orders (bay_id)
WHERE bay_id IS NOT NULL
  AND status NOT IN ('закрыт', 'отменён');


-- ============================================================
-- Представление: открытые заказ-наряды
-- ============================================================

CREATE VIEW open_work_orders AS
SELECT
    wo.id_work_order,
    c.full_name       AS client_name,
    cr.plate_number,
    cr.make_model,
    u.full_name       AS mechanic_name,
    wo.status,
    wo.approval_status,
    wo.total_amount,
    wo.scheduled_at
FROM work_orders wo
JOIN cars cr          ON cr.id_car = wo.car_id
JOIN clients c        ON c.id_client = cr.client_id
LEFT JOIN mechanics m ON m.id_mechanic = wo.mechanic_id
LEFT JOIN users u     ON u.id_user = m.user_id
WHERE wo.status NOT IN ('закрыт', 'отменён');


-- ============================================================
-- Процедура закрытия заказ-наряда
-- ============================================================

CREATE OR REPLACE PROCEDURE close_work_order(p_work_order_id INT, p_act_file VARCHAR(255))
LANGUAGE plpgsql
AS $$
DECLARE
    v_status   VARCHAR(20);
    v_approval VARCHAR(20);
    v_paid     BOOLEAN;
BEGIN
    SELECT status, approval_status INTO v_status, v_approval
    FROM work_orders WHERE id_work_order = p_work_order_id;

    IF v_status IS NULL THEN
        RAISE EXCEPTION 'Заказ-наряд % не найден', p_work_order_id;
    END IF;

    IF v_status <> 'готов' THEN
        RAISE EXCEPTION 'Нельзя закрыть наряд: статус "%", а не "готов"', v_status;
    END IF;

    IF v_approval <> 'принята' THEN
        RAISE EXCEPTION 'Нельзя закрыть наряд: смета не принята клиентом';
    END IF;

    SELECT EXISTS (SELECT 1 FROM payments WHERE work_order_id = p_work_order_id) INTO v_paid;
    IF NOT v_paid THEN
        RAISE EXCEPTION 'Нельзя закрыть наряд: оплата не зафиксирована';
    END IF;

    UPDATE work_orders
    SET status = 'закрыт', act_file = p_act_file, closed_at = now()
    WHERE id_work_order = p_work_order_id;
END;
$$;


-- ============================================================
-- Триггеры: резервирование запчастей при добавлении/удалении позиции наряда
-- При нехватке свободного остатка позиция сохраняется без резерва (is_reserved = false, «под заказ»)
-- ============================================================

CREATE OR REPLACE FUNCTION trg_fn_reserve_part()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.part_id IS NOT NULL THEN
        UPDATE parts
        SET reserved_qty = reserved_qty + NEW.quantity
        WHERE id_part = NEW.part_id
          AND stock_qty - reserved_qty >= NEW.quantity;

        NEW.is_reserved := FOUND;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_woi_reserve
BEFORE INSERT ON work_order_items
FOR EACH ROW
EXECUTE FUNCTION trg_fn_reserve_part();

CREATE OR REPLACE FUNCTION trg_fn_release_part()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.is_reserved THEN
        UPDATE parts SET reserved_qty = reserved_qty - OLD.quantity
        WHERE id_part = OLD.part_id;
    END IF;
    RETURN OLD;
END;
$$;

CREATE TRIGGER trg_woi_release
AFTER DELETE ON work_order_items
FOR EACH ROW
EXECUTE FUNCTION trg_fn_release_part();


-- ============================================================
-- Триггер: запрет изменения журнала аудита
-- ============================================================

CREATE OR REPLACE FUNCTION trg_fn_audit_no_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Записи audit_log нельзя изменять';
END;
$$;

CREATE TRIGGER trg_audit_no_update
BEFORE UPDATE ON audit_log
FOR EACH ROW
EXECUTE FUNCTION trg_fn_audit_no_update();
