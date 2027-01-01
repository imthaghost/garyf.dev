func main() {
	// configuration for tor client
	tor := ht.Tor {
		MaxTimeout: 20 * time.Second,
		MaxIdleConnections: 10,
	}

	// new instance of tor client
	torClient := tor.New()

	// check current requesting IP
	torIP1, err := getIP(torClient)
	if err != nil {
		fmt.Println(err)
	}

	// give the tor Client a new IP
	tor.NewIP()
	torIP2, err := getIP(torClient)
	if err != nil {
		fmt.Println(err)
	}

	// check
	if torIP1 != torIP2 {
		fmt.Println("Success")
	}
}