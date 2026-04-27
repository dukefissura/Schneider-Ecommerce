-- MySQL dump 10.13  Distrib 9.6.0, for Win64 (x86_64)
--
-- Host: localhost    Database: ecommerce_ferragem
-- ------------------------------------------------------
-- Server version	9.6.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `ecommerce_ferragem`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `ecommerce_ferragem` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `ecommerce_ferragem`;

--
-- Table structure for table `activitylogs`
--

DROP TABLE IF EXISTS `activitylogs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `activitylogs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `entity` varchar(60) DEFAULT NULL,
  `entityId` int DEFAULT NULL,
  `detail` text,
  `ip` varchar(45) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `userId` (`userId`),
  CONSTRAINT `activitylogs_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activitylogs`
--

LOCK TABLES `activitylogs` WRITE;
/*!40000 ALTER TABLE `activitylogs` DISABLE KEYS */;
/*!40000 ALTER TABLE `activitylogs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `addresses`
--

DROP TABLE IF EXISTS `addresses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `addresses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `name` varchar(100) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `cep` varchar(10) NOT NULL,
  `street` varchar(150) NOT NULL,
  `number` varchar(10) NOT NULL,
  `complement` varchar(100) DEFAULT NULL,
  `neighborhood` varchar(100) NOT NULL,
  `city` varchar(100) NOT NULL,
  `state` varchar(2) NOT NULL,
  `isDefault` tinyint(1) DEFAULT '0',
  `createdAt` datetime DEFAULT NULL,
  `updatedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `userId` (`userId`),
  CONSTRAINT `addresses_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `addresses`
--

LOCK TABLES `addresses` WRITE;
/*!40000 ALTER TABLE `addresses` DISABLE KEYS */;
INSERT INTO `addresses` VALUES (1,2,'Luan Garcia','55999533611','97513222','Rua Doutor Fábio de Barros','120','','Santo Inácio','Uruguaiana','RS',0,'2026-04-07 14:24:37','2026-04-07 14:24:37'),(2,2,'Luan Garcia','55999533611','97513222','Rua Doutor Fábio de Barros','120','','Santo Inácio','Uruguaiana','RS',0,'2026-04-07 18:38:41','2026-04-07 18:38:41'),(3,2,'Luan Garcia','55999533611','97513222','Rua Doutor Fábio de Barros','120','','Santo Inácio','Uruguaiana','RS',0,'2026-04-07 18:45:11','2026-04-07 18:45:11'),(4,2,'Luan Garcia','55999533611','97513222','Rua Doutor Fábio de Barros','120','','Santo Inácio','Uruguaiana','RS',0,'2026-04-07 18:45:31','2026-04-07 18:45:31'),(5,2,'Luan Garcia','55999533611','97513222','Rua Doutor Fábio de Barros','120','','Santo Inácio','Uruguaiana','RS',0,'2026-04-07 20:39:17','2026-04-07 20:39:17'),(6,2,'Luan Garcia','55999533611','97513222','Rua Doutor Fábio de Barros','120','','Santo Inácio','Uruguaiana','RS',0,'2026-04-13 15:57:07','2026-04-13 15:57:07'),(7,27,'Luan Garcia','55999533611','97513222','Rua Doutor Fábio de Barros','120','','Santo Inácio','Uruguaiana','RS',0,'2026-04-15 14:36:06','2026-04-15 14:36:06');
/*!40000 ALTER TABLE `addresses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `banners`
--

DROP TABLE IF EXISTS `banners`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `banners` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(150) NOT NULL,
  `subtitle` varchar(255) DEFAULT NULL,
  `imageUrl` varchar(500) NOT NULL,
  `linkUrl` varchar(500) DEFAULT NULL,
  `buttonText` varchar(60) DEFAULT NULL,
  `position` int DEFAULT '0',
  `isActive` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `banners`
--

LOCK TABLES `banners` WRITE;
/*!40000 ALTER TABLE `banners` DISABLE KEYS */;
INSERT INTO `banners` VALUES (1,'Teste Banner',NULL,'/banners/test.png',NULL,NULL,99,0,'2026-04-15 17:42:58','2026-04-15 17:42:58');
/*!40000 ALTER TABLE `banners` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text,
  `image` varchar(255) DEFAULT NULL,
  `createdAt` datetime DEFAULT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  UNIQUE KEY `name_2` (`name`),
  UNIQUE KEY `name_3` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (3,'Duchas','Produtos hidráulicos e chuveiros',NULL,'2026-04-06 20:26:38','2026-04-06 20:26:38'),(4,'Purificador de água',NULL,NULL,'2026-04-08 19:25:05','2026-04-08 19:25:05'),(5,'Torneiras Eletricas',NULL,NULL,'2026-04-08 19:26:00','2026-04-08 19:26:00'),(6,'Torneiras, pias em geral',NULL,NULL,'2026-04-08 19:26:20','2026-04-08 19:26:20'),(7,'Interruptores e tomadas',NULL,NULL,'2026-04-08 19:27:07','2026-04-08 19:27:07'),(8,'Luminarias, lampadas e refletores',NULL,NULL,'2026-04-08 19:27:24','2026-04-08 19:27:24');
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `coupons`
--

DROP TABLE IF EXISTS `coupons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coupons` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(50) NOT NULL,
  `description` varchar(200) DEFAULT NULL,
  `discountType` enum('percentage','fixed') DEFAULT 'percentage',
  `discountValue` decimal(10,2) NOT NULL,
  `maxUses` int DEFAULT NULL,
  `currentUses` int DEFAULT '0',
  `minOrderValue` decimal(10,2) DEFAULT '0.00',
  `validFrom` datetime NOT NULL,
  `validUntil` datetime NOT NULL,
  `isActive` tinyint(1) DEFAULT '1',
  `createdAt` datetime DEFAULT NULL,
  `updatedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  UNIQUE KEY `code_2` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `coupons`
--

LOCK TABLES `coupons` WRITE;
/*!40000 ALTER TABLE `coupons` DISABLE KEYS */;
/*!40000 ALTER TABLE `coupons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `favorites`
--

DROP TABLE IF EXISTS `favorites`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `favorites` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `productId` int NOT NULL,
  `createdAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `favorites_user_id_product_id` (`userId`,`productId`),
  KEY `productId` (`productId`),
  CONSTRAINT `favorites_ibfk_3` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `favorites_ibfk_4` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `favorites`
--

LOCK TABLES `favorites` WRITE;
/*!40000 ALTER TABLE `favorites` DISABLE KEYS */;
/*!40000 ALTER TABLE `favorites` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `type` enum('order_confirmed','order_shipped','order_delivered','payment_received','product_review','promotion') NOT NULL,
  `title` varchar(150) NOT NULL,
  `message` text NOT NULL,
  `relatedOrderId` int DEFAULT NULL,
  `relatedProductId` int DEFAULT NULL,
  `isRead` tinyint(1) DEFAULT '0',
  `createdAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `userId` (`userId`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `orderId` int DEFAULT NULL,
  `productId` int DEFAULT NULL,
  `quantity` int NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) DEFAULT NULL,
  `createdAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `orderId` (`orderId`),
  KEY `productId` (`productId`),
  CONSTRAINT `order_items_ibfk_5` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `order_items_ibfk_6` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (2,2,3,1,278.00,278.00,'2026-04-07 18:45:13'),(3,3,3,1,278.00,278.00,'2026-04-07 18:45:34'),(4,4,1,1,290.00,290.00,'2026-04-07 20:39:20'),(5,5,8,1,45.99,45.99,'2026-04-15 14:36:17');
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int DEFAULT NULL,
  `orderNumber` varchar(255) DEFAULT NULL,
  `status` enum('pending','processing','shipped','delivered','cancelled') DEFAULT 'pending',
  `totalPrice` decimal(10,2) DEFAULT NULL,
  `shippingAddress` text,
  `paymentStatus` enum('pending','completed','failed') DEFAULT 'pending',
  `paymentMethod` varchar(255) DEFAULT NULL,
  `stripePaymentId` varchar(255) DEFAULT NULL,
  `createdAt` datetime DEFAULT NULL,
  `updatedAt` datetime DEFAULT NULL,
  `trackingCode` varchar(255) DEFAULT NULL,
  `trackingUrl` varchar(255) DEFAULT NULL,
  `notes` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `orderNumber` (`orderNumber`),
  UNIQUE KEY `orderNumber_2` (`orderNumber`),
  UNIQUE KEY `orderNumber_3` (`orderNumber`),
  KEY `userId` (`userId`),
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (2,2,'ORD-1775587513131','pending',278.00,'Rua Doutor Fábio de Barros, 120 - Santo Inácio, Uruguaiana - RS, 97513222','pending',NULL,NULL,'2026-04-07 18:45:13','2026-04-07 18:45:13',NULL,NULL,NULL),(3,2,'ORD-1775587534454','pending',278.00,'Rua Doutor Fábio de Barros, 120 - Santo Inácio, Uruguaiana - RS, 97513222','pending',NULL,NULL,'2026-04-07 18:45:34','2026-04-07 18:45:34',NULL,NULL,NULL),(4,2,'ORD-1775594360222','pending',290.00,'Rua Doutor Fábio de Barros, 120 - Santo Inácio, Uruguaiana - RS, 97513222','pending',NULL,NULL,'2026-04-07 20:39:20','2026-04-08 14:43:16',NULL,NULL,NULL),(5,27,'ORD-1776263777831','delivered',45.99,'Rua Doutor Fábio de Barros, 120 - Santo Inácio, Uruguaiana - RS, 97513222','pending',NULL,NULL,'2026-04-15 14:36:17','2026-04-15 14:44:47',NULL,NULL,NULL);
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_images`
--

DROP TABLE IF EXISTS `product_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_images` (
  `id` int NOT NULL AUTO_INCREMENT,
  `productId` int DEFAULT NULL,
  `imageUrl` varchar(255) NOT NULL,
  `altText` varchar(255) DEFAULT 'Product image',
  `displayOrder` int DEFAULT '0',
  `isPrimary` tinyint(1) DEFAULT '0',
  `createdAt` datetime DEFAULT NULL,
  `updatedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `productId` (`productId`),
  CONSTRAINT `product_images_ibfk_1` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_images`
--

LOCK TABLES `product_images` WRITE;
/*!40000 ALTER TABLE `product_images` DISABLE KEYS */;
INSERT INTO `product_images` VALUES (1,4,'/images/products/product-4-177562411248275mf7et67.png','Ducha Zagonel SS 3t',0,1,'2026-04-08 04:55:12','2026-04-08 04:55:12'),(4,4,'/images/products/product-4-1775624425169k9vb3gtqx.png','Ducha Zagonel SS 3t',1,0,'2026-04-08 05:00:25','2026-04-08 05:00:25'),(5,4,'/images/products/product-4-17756249668671ub170z1a.png','Ducha Zagonel SS 3t',2,0,'2026-04-08 05:09:26','2026-04-08 05:09:26'),(11,7,'/images/products/product-7-17756776318120c5jmtetn.png','Refil de Purificador Herc',0,1,'2026-04-08 19:47:11','2026-04-08 19:47:11');
/*!40000 ALTER TABLE `product_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text,
  `price` decimal(10,2) NOT NULL,
  `image` varchar(255) DEFAULT NULL,
  `stock` int DEFAULT '0',
  `categoryId` int DEFAULT NULL,
  `sku` varchar(255) DEFAULT NULL,
  `active` tinyint(1) DEFAULT '1',
  `createdAt` datetime DEFAULT NULL,
  `updatedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sku` (`sku`),
  UNIQUE KEY `sku_2` (`sku`),
  UNIQUE KEY `sku_3` (`sku`),
  KEY `categoryId` (`categoryId`),
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`categoryId`) REFERENCES `categories` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'Ducha Zagonel Ducali 7500w','Ducha eletrônica Zagonel Ducali com potência de 7500W. Aquecimento instantâneo de água.',290.00,'/images/image-1775510217055.png',8,3,'ZAG-DUCALI-7500',1,'2026-04-06 20:26:38','2026-04-07 20:39:20'),(3,'Ducha Zagonel Master banho 7500w','',278.00,'/images/image-1775594526879.png',4,3,'SKU-1775509714871',1,'2026-04-06 21:08:34','2026-04-07 20:42:06'),(4,'Ducha Zagonel SS 3t','',324.00,'/images/products/product-4-177562411248275mf7et67.png',7,3,'SKU-1775622639317',1,'2026-04-08 04:30:39','2026-04-08 04:55:12'),(7,'Refil de Purificador Herc','Com capacidade de filtragem de 1.500 litros, o Refil para Purificador da HERC é universal e limpa a água com carvão ativado, ideal para filtrar impurezas.\n\nCom apenas um refil, você garante a mesma quantidade de água fresca que teria com 75 galões de 20 litros!',25.00,'/images/products/product-7-17756776318120c5jmtetn.png',5,4,'SKU-1775677620172',1,'2026-04-08 19:47:00','2026-04-08 19:47:11'),(8,'Purificador de Parede com Bica Móvel Herc','Água limpa e fresca sem sabores indesejados. Um modelo de fácil instalação que encaixa na bancada da sua cozinha. Com design moderno e versátil, possui duas saídas de água, que permitem que você escolha entre lavar a louça ou utilizar água filtrada para sua hidratação. ',45.99,'/images/image-1775760049387.png',15,4,'SKU-1775760049707',1,'2026-04-09 18:40:49','2026-04-15 17:43:48');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reviews`
--

DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reviews` (
  `id` int NOT NULL AUTO_INCREMENT,
  `productId` int NOT NULL,
  `userId` int NOT NULL,
  `rating` int NOT NULL,
  `title` varchar(100) NOT NULL,
  `comment` text,
  `verified` tinyint(1) DEFAULT '0',
  `helpful` int DEFAULT '0',
  `unhelpful` int DEFAULT '0',
  `createdAt` datetime DEFAULT NULL,
  `updatedAt` datetime DEFAULT NULL,
  `approved` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  KEY `productId` (`productId`),
  KEY `userId` (`userId`),
  CONSTRAINT `reviews_ibfk_3` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `reviews_ibfk_4` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviews`
--

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shippingsettings`
--

DROP TABLE IF EXISTS `shippingsettings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shippingsettings` (
  `key` varchar(50) NOT NULL,
  `value` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shippingsettings`
--

LOCK TABLES `shippingsettings` WRITE;
/*!40000 ALTER TABLE `shippingsettings` DISABLE KEYS */;
INSERT INTO `shippingsettings` VALUES ('default_rate','25.00'),('free_shipping_threshold','299.00');
/*!40000 ALTER TABLE `shippingsettings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `shippingzones`
--

DROP TABLE IF EXISTS `shippingzones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `shippingzones` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `cepStart` varchar(8) DEFAULT NULL,
  `cepEnd` varchar(8) DEFAULT NULL,
  `state` varchar(2) DEFAULT NULL,
  `price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `estimatedDays` int DEFAULT '7',
  `isActive` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `shippingzones`
--

LOCK TABLES `shippingzones` WRITE;
/*!40000 ALTER TABLE `shippingzones` DISABLE KEYS */;
/*!40000 ALTER TABLE `shippingzones` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stockmovements`
--

DROP TABLE IF EXISTS `stockmovements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stockmovements` (
  `id` int NOT NULL AUTO_INCREMENT,
  `productId` int NOT NULL,
  `type` enum('in','out','adjustment') NOT NULL,
  `quantity` int NOT NULL,
  `reason` varchar(200) DEFAULT NULL,
  `userId` int DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `productId` (`productId`),
  CONSTRAINT `stockmovements_ibfk_1` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stockmovements`
--

LOCK TABLES `stockmovements` WRITE;
/*!40000 ALTER TABLE `stockmovements` DISABLE KEYS */;
INSERT INTO `stockmovements` VALUES (1,8,'adjustment',15,'Teste via script',2,'2026-04-15 17:43:48');
/*!40000 ALTER TABLE `stockmovements` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `storesettings`
--

DROP TABLE IF EXISTS `storesettings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `storesettings` (
  `key` varchar(80) NOT NULL,
  `value` text,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `storesettings`
--

LOCK TABLES `storesettings` WRITE;
/*!40000 ALTER TABLE `storesettings` DISABLE KEYS */;
INSERT INTO `storesettings` VALUES ('maintenance_message','Estamos em manutenção. Voltamos em breve!'),('maintenance_mode','false'),('medium_banner_1_alt','Banner médio 1'),('medium_banner_1_image','http://localhost:5000/images/6f4858be749086fb363a0ca5d617c232.png'),('medium_banner_1_link','/products'),('medium_banner_2_alt','Banner médio 2'),('medium_banner_2_image','/banners/banner-medio-2.png'),('medium_banner_2_link','/products'),('medium_banner_3_alt','Banner médio 3'),('medium_banner_3_image','/banners/banner-medio-3.png'),('medium_banner_3_link','/products'),('medium_banner_4_alt','Banner médio 4'),('medium_banner_4_image','/banners/banner-medio-4.png'),('medium_banner_4_link','/products'),('store_address','Rua Cabo Luís Quevedo, 4475, Uruguaiana — RS'),('store_cnpj','14.654.331/0001-50'),('store_description','Sua loja de ferragens e materiais de construção em Uruguaiana.'),('store_email','ecommerce@ferragemschneider.com'),('store_facebook',''),('store_instagram',''),('store_name','Ferragens Schneider'),('store_phone','(55) 3412-2982'),('store_whatsapp','5555341229820');
/*!40000 ALTER TABLE `storesettings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `cpf` varchar(255) DEFAULT NULL,
  `role` enum('customer','admin') DEFAULT 'customer',
  `createdAt` datetime DEFAULT NULL,
  `updatedAt` datetime DEFAULT NULL,
  `resetToken` varchar(255) DEFAULT NULL,
  `resetTokenExpires` datetime DEFAULT NULL,
  `emailVerified` tinyint(1) NOT NULL DEFAULT '0',
  `emailVerifyToken` varchar(255) DEFAULT NULL,
  `emailVerifyExpires` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `email_2` (`email`),
  UNIQUE KEY `email_3` (`email`),
  UNIQUE KEY `cpf` (`cpf`),
  UNIQUE KEY `cpf_2` (`cpf`),
  UNIQUE KEY `cpf_3` (`cpf`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (2,'Admin Ferragem','admin@ferragem.com','$2a$10$Qb4/xhqwDwMGN/q08ReY6uwY0pRq350oEvQM4CWgP4ueVAAAVVVS.',NULL,NULL,'admin','2026-04-06 20:26:04','2026-04-24 18:51:05',NULL,NULL,1,NULL,NULL),(27,'Luan Garcia','contatowedev@gmail.com','$2a$10$TWBkbFSk5hG6VJwj77ELVOytamrosLOYeb.yk7e1x5GTQl84emlw.','55559995336',NULL,'customer','2026-04-15 00:52:38','2026-04-15 00:52:56',NULL,NULL,1,NULL,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'ecommerce_ferragem'
--

--
-- Dumping routines for database 'ecommerce_ferragem'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-24 16:08:28
