package main

import (
	"encoding/json"
	"fmt"
	"log"
	"time"

	amqp "github.com/rabbitmq/amqp091-go"
)

func main() {
	conn, err := amqp.Dial("amqp://guest:guest@localhost:5672/")
	if err != nil {
		log.Fatalf("Failed to connect to RabbitMQ: %v", err)
	}
	defer conn.Close()

	// 2) Create a channel
	ch, err := conn.Channel()
	if err != nil {
		log.Fatalf("Failed to open a channel: %v", err)
	}
	defer ch.Close()

	// 3) Declare the same queue
	q, err := ch.QueueDeclare(
		"notifications",
		false,
		false,
		false,
		false,
		nil,
	)
	if err != nil {
		log.Fatalf("Failed to declare a queue: %v", err)
	}

	msgs, err := ch.Consume(
		q.Name, // queue
		"",
		true,
		false,
		false,
		false,
		nil,
	)
	fmt.Println("Notification Service: Waiting for messages...")
	for d := range msgs {
		messageBody, err := NotificationUnmarshal(d.Body)
		if err != nil {
			log.Printf("Failed to unmarshal notification: %v", err)
		}

		sendNotificationConsumer(messageBody)
	}
}
func sendNotificationConsumer(n NotificationConsumer) {
	time.Sleep(time.Second * 3)
	fmt.Println("Sent notification: ", n.UserId)
}

func NotificationUnmarshal(n []byte) (notificationStruct NotificationConsumer, err error) {
	err = json.Unmarshal(n, &notificationStruct)
	if err != nil {
		return
	}

	return notificationStruct, err
}

type NotificationConsumer struct {
	UserId     int    `json:"userid"`
	Message    string `json:"message"`
	UserNumber string `json:"usernumber"`
	UserType   string `json:"usertype"`
}
