#!/bin/bash

while(true); do
    if ! pgrep playwright > /dev/null
    then
	npm start ergamon memefi
	# npm run dev ergamon memefi closeBrowser
    else
	echo Already playwright working
    fi
    echo Waiting 20 min...
    sleep 1200
done